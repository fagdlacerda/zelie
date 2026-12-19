-- 16_embrulho_e_cupons.sql — embrulho para presente cobrado pelo site
-- e cupons de desconto.
-- Só ACRESCENTA (tabela, colunas) e atualiza a função do 07. Pode rodar de novo.
-- O site que está no ar continua funcionando igual depois de rodar isto: a opção
-- nasce DESLIGADA e os pedidos sem embrulho ficam com 0.
-- Cupom também só existe quando as donas criarem um no painel.

-- 1) O ajuste das donas (uma linha só) --------------------------------------
-- A loja lê (precisa mostrar o preço); só admin altera.

create table if not exists embrulho_config (
  id         int primary key default 1 check (id = 1),
  ativo      boolean not null default false,
  preco      numeric(8, 2) not null default 0 check (preco >= 0),
  max_itens  int not null default 4 check (max_itens between 1 and 99)  -- quantos itens cabem em 1 embrulho
);
insert into embrulho_config (id, preco) values (1, 8) on conflict (id) do nothing;  -- 8 = valor de exemplo

alter table embrulho_config enable row level security;
drop policy if exists "todos leem" on embrulho_config;
create policy "todos leem" on embrulho_config for select to anon, authenticated using (true);
drop policy if exists "admin altera" on embrulho_config;
create policy "admin altera" on embrulho_config for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
revoke insert, delete, truncate on embrulho_config from anon, authenticated;
revoke update on embrulho_config from anon;

-- 2) O que fica guardado em cada pedido -------------------------------------
-- embrulho: { "modo": "junto|cada|jeito", "preco": 8, "recado": "...",
--             "itens": [{ "descricao": "Pijama (M)", "quantidade": 1 }] }
-- O preço é o do dia: mudar o ajuste não muda pedido antigo.

alter table pedidos add column if not exists embrulhos      int not null default 0 check (embrulhos between 0 and 999);
alter table pedidos add column if not exists embrulho_total numeric(10, 2) not null default 0 check (embrulho_total >= 0);
alter table pedidos add column if not exists embrulho       jsonb;

-- 3) Cupons de desconto ------------------------------------------------------
-- Só o painel vê a lista. A cliente digita um código e a função conferir_cupom
-- responde se vale e quanto desconta: ninguém consegue listar os códigos.

create table if not exists cupons (
  id          bigserial primary key,
  codigo      text not null unique check (codigo ~ '^[A-Z0-9]{3,20}$'),
  tipo        text not null check (tipo in ('percentual', 'valor')),
  valor       numeric(8, 2) not null check (valor > 0),
  minimo      numeric(8, 2) not null default 0 check (minimo >= 0),  -- compra mínima em produtos
  valido_ate  date,                                                   -- último dia (vazio = sem prazo)
  limite_usos int check (limite_usos > 0),                            -- vazio = sem limite
  ativo       boolean not null default true,
  criado_em   timestamptz not null default now(),
  constraint cupons_percentual_ate_100 check (tipo <> 'percentual' or valor <= 100)
);

alter table cupons enable row level security;
drop policy if exists "painel le" on cupons;
create policy "painel le" on cupons for select to authenticated using (public.pode_ver());
drop policy if exists "admin escreve" on cupons;
create policy "admin escreve" on cupons for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
revoke all on cupons from anon;
revoke all on sequence cupons_id_seq from anon;

-- O desconto vale só para os produtos (não para o frete nem o embrulho).
-- O servidor chama esta MESMA função na hora de cobrar.
-- Uso = pedido pago; o limite pode passar por 1 ou 2 se pagarem no mesmo minuto.
-- Devolve: desconto em reais e motivo vazio, ou desconto 0 e o motivo.
create or replace function public.conferir_cupom(p_codigo text, p_subtotal numeric)
returns table (codigo text, desconto numeric, motivo text)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_codigo text := upper(regexp_replace(coalesce(p_codigo, ''), '\s', '', 'g'));
  v_cup    cupons%rowtype;
begin
  select * into v_cup from cupons c where c.codigo = v_codigo and c.ativo;
  if not found then
    return query select v_codigo, 0::numeric, 'Cupom não encontrado. Confira o código.'::text; return;
  end if;
  if v_cup.valido_ate < (now() at time zone 'America/Sao_Paulo')::date then
    return query select v_codigo, 0::numeric, 'Este cupom já venceu.'::text; return;
  end if;
  if v_cup.limite_usos is not null and v_cup.limite_usos <= (
       select count(*) from pedidos p
        where p.cupom = v_codigo and p.status in ('pago', 'pago_sem_estoque', 'enviado', 'entregue')) then
    return query select v_codigo, 0::numeric, 'Este cupom já foi todo usado.'::text; return;
  end if;
  if coalesce(p_subtotal, 0) < v_cup.minimo then
    return query select v_codigo, 0::numeric,
      'Este cupom vale para compras a partir de R$ ' || replace(v_cup.minimo::text, '.', ',') || ' em produtos.'; return;
  end if;
  return query select v_codigo,
    least(p_subtotal, case when v_cup.tipo = 'percentual' then round(p_subtotal * v_cup.valor / 100, 2) else v_cup.valor end),
    null::text;
end;
$$;

revoke execute on function public.conferir_cupom(text, numeric) from public;
grant  execute on function public.conferir_cupom(text, numeric) to anon, authenticated, service_role;

alter table pedidos add column if not exists cupom    text;
alter table pedidos add column if not exists desconto numeric(10, 2) not null default 0;
alter table pedidos drop constraint if exists pedidos_desconto_confere;
alter table pedidos add constraint pedidos_desconto_confere check (desconto between 0 and subtotal);
create index if not exists pedidos_cupom_idx on pedidos (cupom) where cupom is not null;

-- o total agora soma o embrulho e tira o desconto
alter table pedidos drop constraint if exists pedidos_check;
alter table pedidos drop constraint if exists pedidos_total_confere;
alter table pedidos add constraint pedidos_total_confere check (total = subtotal + frete + embrulho_total - desconto);

-- 4) Pedido pago vira venda, com embrulho e desconto ---------------------------
-- Igual ao 07_confirmar_pagamento.sql, com três diferenças: a observação da
-- venda fala do embrulho e do cupom; o embrulho entra como um item da venda; e o
-- desconto é repartido no preço dos produtos, para lucro e margem saírem certos
-- (o arredondamento pode dar diferença de centavos; o valor exato está no pedido).

create or replace function public.confirmar_pedido_pago(
  p_codigo     uuid,
  p_transacao  text,
  p_valor_pago numeric,
  p_metodo     text,
  p_parcelas   int,
  p_recibo     text
) returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ped    pedidos%rowtype;
  v_item   pedido_itens%rowtype;
  v_var    variacoes%rowtype;
  v_falta  text := null;
  v_venda  bigint := null;
  v_custo  numeric;
  v_forma  text;
begin
  select * into v_ped from pedidos where codigo = p_codigo for update;
  if not found then
    raise exception 'Pedido não encontrado.';
  end if;

  -- Aviso repetido da mesma transação: já foi feito.
  if v_ped.transacao_id = p_transacao then
    return 'ja_confirmado';
  end if;

  -- Pedido já pago por OUTRA transação: só anota (a loja devolve um dos dois).
  if v_ped.status in ('pago', 'pago_sem_estoque', 'enviado', 'entregue') then
    update pedidos
       set observacao_loja = concat_ws(E'\n', observacao_loja,
             'ATENÇÃO: pago de novo (transação ' || p_transacao || ', R$ ' || p_valor_pago || '). Devolver pelo app.')
     where id = v_ped.id;
    return 'pagamento_repetido';
  end if;

  -- Confere o estoque de todos os itens antes de mexer em qualquer um.
  for v_item in select * from pedido_itens where pedido_id = v_ped.id order by variacao_id loop
    if v_item.produto_id is null then
      v_falta := coalesce(v_falta || '; ', '') || v_item.descricao || ' (produto apagado)';
    elsif v_item.variacao_id is not null then
      select * into v_var from variacoes
       where id = v_item.variacao_id and produto_id = v_item.produto_id
       for update;  -- trava: uma venda do painel ao mesmo tempo não fura o estoque
      if not found then
        v_falta := coalesce(v_falta || '; ', '') || v_item.descricao || ' (opção apagada)';
      elsif v_var.estoque < v_item.quantidade then
        v_falta := coalesce(v_falta || '; ', '') || v_item.descricao || ' (tem ' || v_var.estoque || ')';
      end if;
    elsif v_item.variacao_id is null and exists (select 1 from variacoes where produto_id = v_item.produto_id) then
      v_falta := coalesce(v_falta || '; ', '') || v_item.descricao || ' (opção apagada)';
    end if;
  end loop;

  if v_falta is null then
    v_forma := case p_metodo
                 when 'pix' then 'Pix'
                 when 'credit_card' then 'Cartão' || case when p_parcelas > 1 then ' ' || p_parcelas || 'x' else '' end
                 else p_metodo
               end;

    insert into vendas (data, canal, forma_pagamento, cliente, observacao, criado_por)
    values ((now() at time zone 'America/Sao_Paulo')::date, 'Site', v_forma,
            v_ped.nome || ' (' || v_ped.whatsapp || ')',
            'Pedido do site ' || left(v_ped.codigo::text, 8)
              || case when v_ped.embrulhos > 0 then ' · ' || v_ped.embrulhos || ' embrulho(s) para presente'
                      when v_ped.presente then ' · embalagem para presente' else '' end
              || case when v_ped.desconto > 0 then ' · cupom ' || v_ped.cupom || ' (-R$ ' || replace(v_ped.desconto::text, '.', ',') || ')' else '' end
              || ' · ' || coalesce(v_ped.frete_servico, v_ped.entrega),
            null)
    returning id into v_venda;

    for v_item in select * from pedido_itens where pedido_id = v_ped.id loop
      v_custo := (select preco_custo from custos where produto_id = v_item.produto_id);
      if v_item.variacao_id is not null then
        update variacoes set estoque = estoque - v_item.quantidade where id = v_item.variacao_id;
        v_custo := coalesce((select preco_custo from custos_variacoes where variacao_id = v_item.variacao_id), v_custo);
      end if;
      insert into venda_itens (venda_id, produto_id, variacao_id, descricao, quantidade, preco_unitario, custo_unitario)
      values (v_venda, v_item.produto_id, v_item.variacao_id, v_item.descricao, v_item.quantidade,
              round(v_item.preco_unitario * (1 - v_ped.desconto / nullif(v_ped.subtotal, 0)), 2), v_custo);
    end loop;

    -- O embrulho foi cobrado: entra na venda (sem produto, então não mexe em estoque).
    if v_ped.embrulho_total > 0 then
      insert into venda_itens (venda_id, descricao, quantidade, preco_unitario)
      values (v_venda, 'Embrulho para presente', v_ped.embrulhos, v_ped.embrulho_total / v_ped.embrulhos);
    end if;
  end if;

  update pedidos
     set status           = case when v_falta is null then 'pago' else 'pago_sem_estoque' end,
         pago_em          = now(),
         valor_pago       = p_valor_pago,
         metodo_pagamento = p_metodo,
         parcelas         = p_parcelas,
         transacao_id     = p_transacao,
         recibo_url       = p_recibo,
         venda_id         = v_venda,
         observacao_loja  = case when v_falta is null then observacao_loja
                                 else concat_ws(E'\n', observacao_loja, 'Pago, mas sem estoque: ' || v_falta) end
   where id = v_ped.id;

  return case when v_falta is null then 'pago' else 'pago_sem_estoque' end;
end;
$$;

-- Só o servidor (chave de serviço) pode chamar.
revoke execute on function public.confirmar_pedido_pago(uuid, text, numeric, text, int, text) from public, anon, authenticated;
grant  execute on function public.confirmar_pedido_pago(uuid, text, numeric, text, int, text) to service_role;
