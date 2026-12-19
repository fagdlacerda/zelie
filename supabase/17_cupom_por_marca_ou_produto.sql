-- Cupom que vale só para uma marca ou só para os produtos escolhidos (19/12/2026).
-- Precisa do 16. Só acréscimos; pode rodar de novo sem problema.
-- Ordem: 1) este arquivo; 2) publicar a função criar-pedido; 3) publicar o site.

-- 1) Onde o cupom vale: tudo vazio = todos os produtos --------------------------
alter table cupons add column if not exists marca    text;
alter table cupons add column if not exists produtos int[];
alter table cupons drop constraint if exists cupons_alcance;
alter table cupons add constraint cupons_alcance check (
  (marca is null or produtos is null)
  and (marca is null or btrim(marca) <> '')
  and (produtos is null or cardinality(produtos) between 1 and 500));

-- Produtos DESTE pedido que receberam o desconto (vazio = todos).
alter table pedidos add column if not exists cupom_produtos int[];

-- 2) Conferir o cupom olhando os itens da sacola ---------------------------------
-- p_itens: [{"p": id do produto, "valor": preço x quantidade}]
-- O desconto e a compra mínima contam só os produtos em que o cupom vale.
-- Devolve "produtos" = quais da sacola recebem o desconto (vazio = todos).
create or replace function public.conferir_cupom_itens(p_codigo text, p_itens jsonb)
returns table (codigo text, desconto numeric, motivo text, produtos int[])
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_codigo text := upper(regexp_replace(coalesce(p_codigo, ''), '\s', '', 'g'));
  v_cup    cupons%rowtype;
  v_base   numeric;
  v_ids    int[];
  v_motivo text;
begin
  if jsonb_typeof(p_itens) is distinct from 'array' or jsonb_array_length(p_itens) > 200 then
    raise exception 'Itens inválidos.';
  end if;

  select * into v_cup from cupons c where c.codigo = v_codigo and c.ativo;
  if not found then
    v_motivo := 'Cupom não encontrado. Confira o código.';
  elsif v_cup.valido_ate < (now() at time zone 'America/Sao_Paulo')::date then
    v_motivo := 'Este cupom já venceu.';
  elsif v_cup.limite_usos is not null and v_cup.limite_usos <= (
       select count(*) from pedidos p
        where p.cupom = v_codigo and p.status in ('pago', 'pago_sem_estoque', 'enviado', 'entregue')) then
    v_motivo := 'Este cupom já foi todo usado.';
  else
    select coalesce(sum(i.valor), 0), array_agg(distinct i.p) into v_base, v_ids
      from jsonb_to_recordset(p_itens) as i(p int, valor numeric)
     where i.valor > 0
       and (v_cup.produtos is null or i.p = any (v_cup.produtos))
       and (v_cup.marca is null or exists (
             select 1 from produtos pr
              where pr.id = i.p and pr.visivel and lower(btrim(pr.marca)) = lower(btrim(v_cup.marca))));

    if v_ids is null and v_cup.marca is not null then
      v_motivo := 'Este cupom vale só para produtos da marca ' || v_cup.marca || '.';
    elsif v_ids is null and v_cup.produtos is not null then
      v_motivo := 'Este cupom não vale para os produtos da sua sacola.';
    elsif v_base < v_cup.minimo then
      v_motivo := 'Este cupom vale para compras a partir de R$ ' || replace(v_cup.minimo::text, '.', ',')
        || case when v_cup.marca is not null then ' em produtos ' || v_cup.marca
                when v_cup.produtos is not null then ' nos produtos da promoção'
                else ' em produtos' end || '.';
    end if;
  end if;

  if v_motivo is not null then
    return query select v_codigo, 0::numeric, v_motivo, null::int[]; return;
  end if;
  return query select v_codigo,
    least(v_base, case when v_cup.tipo = 'percentual' then round(v_base * v_cup.valor / 100, 2) else v_cup.valor end),
    null::text,
    case when v_cup.marca is null and v_cup.produtos is null then null else v_ids end;
end;
$$;

revoke execute on function public.conferir_cupom_itens(text, jsonb) from public;
grant  execute on function public.conferir_cupom_itens(text, jsonb) to anon, authenticated, service_role;

-- A função antiga continua para o site que já está no ar: cupom geral funciona
-- igual; cupom só de alguns produtos ela recusa, porque não vê os itens.
create or replace function public.conferir_cupom(p_codigo text, p_subtotal numeric)
returns table (codigo text, desconto numeric, motivo text)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if exists (select 1 from cupons c
              where c.codigo = upper(regexp_replace(coalesce(p_codigo, ''), '\s', '', 'g'))
                and c.ativo and (c.marca is not null or c.produtos is not null)) then
    return query select upper(btrim(p_codigo)), 0::numeric, 'Este cupom vale só para alguns produtos. Atualize a página e tente de novo.'::text;
    return;
  end if;
  return query select c.codigo, c.desconto, c.motivo
    from conferir_cupom_itens(p_codigo, jsonb_build_array(jsonb_build_object('p', 0, 'valor', coalesce(p_subtotal, 0)))) c;
end;
$$;

revoke execute on function public.conferir_cupom(text, numeric) from public;
grant  execute on function public.conferir_cupom(text, numeric) to anon, authenticated, service_role;

-- 3) Na venda, o desconto cai só nos produtos do cupom ---------------------------
-- Igual ao 16, menos a conta do desconto por item.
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
  v_base   numeric;  -- valor dos produtos em que o cupom vale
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

    select sum(quantidade * preco_unitario) into v_base from pedido_itens
     where pedido_id = v_ped.id and (v_ped.cupom_produtos is null or produto_id = any (v_ped.cupom_produtos));

    for v_item in select * from pedido_itens where pedido_id = v_ped.id loop
      v_custo := (select preco_custo from custos where produto_id = v_item.produto_id);
      if v_item.variacao_id is not null then
        update variacoes set estoque = estoque - v_item.quantidade where id = v_item.variacao_id;
        v_custo := coalesce((select preco_custo from custos_variacoes where variacao_id = v_item.variacao_id), v_custo);
      end if;
      insert into venda_itens (venda_id, produto_id, variacao_id, descricao, quantidade, preco_unitario, custo_unitario)
      values (v_venda, v_item.produto_id, v_item.variacao_id, v_item.descricao, v_item.quantidade,
              case when v_ped.desconto > 0 and (v_ped.cupom_produtos is null or v_item.produto_id = any (v_ped.cupom_produtos))
                   then round(v_item.preco_unitario * (1 - v_ped.desconto / nullif(v_base, 0)), 2)
                   else v_item.preco_unitario end, v_custo);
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

-- 4) Descrição do Body Splash Daanny ----------------------------------------------
-- A do arquivo 13 foi desfeita por uma aba antiga do painel. Só troca se o texto
-- ainda for o antigo.
update produtos set descricao = $d$Um perfume delicado e marcante para acompanhar você o dia todo. O Body Splash Daanny é uma fragrância floral ambarada amadeirada, que combina a luminosidade do jasmim, o toque sensual do âmbar e a elegância do cedro.

Com o requinte da Forbelle Professional, perfuma o corpo com toque suave e transforma o pós-banho no melhor momento do dia.

Notas da fragrância
• Jasmim solar: floral e luminoso
• Âmbar translúcido: quente e sensual
• Cedro: amadeirado e elegante

Como usar
Borrife no corpo, mantendo uma pequena distância da pele, principalmente no pescoço, colo, braços e pulsos. Reaplique sempre que quiser renovar o perfume. Evite o contato com os olhos.

Marca: Forbelle Professional
Conteúdo: 200 ml$d$
 where id = 45 and md5(descricao) = 'f0ba82dccdf43b4780f221f02c43276a';
