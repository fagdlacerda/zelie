-- =====================================================================
-- Zeliê — ajustes da revisão do banco (17/12/2026)
-- Rode este arquivo no SQL Editor do Supabase DEPOIS do 03_visualizadores.sql.
-- Pode rodar de novo sem problema: ele não duplica nada.
-- Não muda nada no visual nem no jeito de usar o painel.
-- =====================================================================


-- 1) Cancelar venda sem devolver estoque em dobro ------------------------
-- Antes: a função conferia "não está cancelada" e só depois marcava. Dois
-- cancelamentos ao mesmo tempo (clique duplo, duas abas) passavam os dois
-- pela conferência e devolviam o estoque 2x.
-- Agora: marca como cancelada PRIMEIRO, com a condição "and not cancelada".
-- O UPDATE trava a linha; o segundo cancelamento espera, vê que já está
-- cancelada e para com erro.
-- Também soma as quantidades por opção: se a mesma opção aparecia em dois
-- itens da venda, o UPDATE ... FROM antigo devolvia só um deles.

create or replace function public.cancelar_venda(p_venda_id bigint)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Sem permissão para cancelar vendas.';
  end if;

  update vendas set cancelada = true
   where id = p_venda_id and not cancelada;
  if not found then
    raise exception 'Venda não encontrada ou já cancelada.';
  end if;

  update variacoes v
     set estoque = v.estoque + s.qtd
    from (select variacao_id, sum(quantidade) as qtd
            from venda_itens
           where venda_id = p_venda_id and variacao_id is not null
           group by variacao_id) s
   where v.id = s.variacao_id;
end;
$$;

revoke execute on function public.cancelar_venda(bigint) from public, anon;
grant  execute on function public.cancelar_venda(bigint) to authenticated;


-- 2) Estoque e preço nunca negativos --------------------------------------
-- (conferido em 17/12/2026: nenhum registro atual é negativo)

alter table variacoes drop constraint if exists variacoes_estoque_nao_negativo;
alter table variacoes add constraint variacoes_estoque_nao_negativo check (estoque >= 0);

alter table produtos drop constraint if exists produtos_preco_nao_negativo;
alter table produtos add constraint produtos_preco_nao_negativo check (preco >= 0);


-- 3) Índices nas ligações entre tabelas ----------------------------------
-- Deixam rápidas as buscas "opções do produto X", "itens da venda Y" etc.

create index if not exists variacoes_produto_id_idx   on variacoes   (produto_id);
create index if not exists produtos_categoria_id_idx  on produtos    (categoria_id);
create index if not exists venda_itens_venda_id_idx   on venda_itens (venda_id);
create index if not exists venda_itens_produto_id_idx on venda_itens (produto_id);
create index if not exists venda_itens_variacao_id_idx on venda_itens (variacao_id);


-- 4) Funções do painel só para quem está logado ---------------------------
-- pode_ver() e meu_papel() só são usadas no painel, depois do login.
-- ATENÇÃO: is_admin() NÃO entra aqui. A regra de leitura pública da loja
-- usa is_admin(); tirar do anon faria a vitrine parar de mostrar produtos.

revoke execute on function public.pode_ver()  from public, anon;
grant  execute on function public.pode_ver()  to authenticated;
revoke execute on function public.meu_papel() from public, anon;
grant  execute on function public.meu_papel() to authenticated;
