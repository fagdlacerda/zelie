-- 07_confirmar_pagamento.sql — pedido pago pelo site vira venda e baixa o estoque
-- (passo 4 do pagamento). Só ACRESCENTA uma função; não muda tabela nenhuma.
--
-- Quem chama: a Edge Function "confirmar-pagamento", com a chave de serviço,
-- DEPOIS de conferir na InfinitePay (payment_check) que o pagamento entrou e
-- que o valor bate. Ninguém do site (anon) nem do painel (authenticated) pode
-- chamar: senão daria para marcar pedido como pago sem pagar.
--
-- O que faz, tudo de uma vez (ou nada):
--   1. trava o pedido (duas confirmações ao mesmo tempo não duplicam a venda);
--   2. se já foi confirmado, não faz nada de novo (a InfinitePay repete avisos);
--   3. confere o estoque de cada item (travando as linhas, como registrar_venda);
--   4. tem estoque: cria a venda (aparece na aba Vendas, com custo e lucro),
--      baixa o estoque e marca o pedido como "pago";
--      falta estoque: NÃO mexe no estoque e marca "pago_sem_estoque" (a loja
--      fala com a cliente: troca ou devolve o dinheiro pelo app da InfinitePay);
--   5. guarda os dados do pagamento (transação, valor, Pix/cartão, recibo).
--
-- Retorna: 'pago', 'pago_sem_estoque', 'ja_confirmado' ou 'pagamento_repetido'
-- (o mesmo link pago 2 vezes: fica anotado para a loja devolver).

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
              || case when v_ped.presente then ' · embalagem para presente' else '' end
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
      values (v_venda, v_item.produto_id, v_item.variacao_id, v_item.descricao, v_item.quantidade, v_item.preco_unitario, v_custo);
    end loop;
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
