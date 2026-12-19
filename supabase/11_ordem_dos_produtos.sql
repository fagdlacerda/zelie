-- =====================================================================
-- 11) Ordem dos produtos na tela da categoria (a dona escolhe no painel)
-- Só acrescenta: nenhum produto, preço ou estoque é alterado.
--
-- produtos.posicao: 1 = primeiro (o grande), 2, 3... ; vazio = a dona não mexeu.
-- Na loja aparecem primeiro os que têm posição e depois o resto, do mais novo
-- para o mais antigo. Então produto novo entra sozinho, sem bagunçar a escolha.
-- =====================================================================

alter table produtos add column if not exists posicao integer;
alter table produtos drop constraint if exists produtos_posicao_positiva;
alter table produtos add constraint produtos_posicao_positiva check (posicao > 0);

-- Grava a ordem de UMA categoria, tudo ou nada. p_ids = produtos na ordem escolhida;
-- os da categoria que não vierem na lista ficam sem posição. [] = volta ao automático.
-- SECURITY INVOKER: as regras de acesso (RLS) da tabela continuam valendo.
create or replace function public.salvar_ordem_categoria(p_categoria_id int, p_ids int[])
returns void
language plpgsql
security invoker
set search_path = public
as $$
begin
  if not is_admin() then
    raise exception 'Só as donas podem mudar a ordem.';
  end if;
  if exists (
    select 1 from unnest(coalesce(p_ids, '{}')) as x(id)
    left join produtos p on p.id = x.id and p.categoria_id = p_categoria_id
    where p.id is null
  ) then
    raise exception 'A lista tem um produto que não é desta categoria. Atualize a página.';
  end if;

  update produtos p
  set posicao = array_position(p_ids, p.id)
  where p.categoria_id = p_categoria_id
    and p.posicao is distinct from array_position(p_ids, p.id);
end;
$$;

revoke execute on function public.salvar_ordem_categoria(int, int[]) from public, anon;
grant  execute on function public.salvar_ordem_categoria(int, int[]) to authenticated;

-- Mudou de categoria: a posição antiga não vale na nova.
create or replace function public.limpar_posicao_ao_trocar_categoria()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.posicao := null;
  return new;
end;
$$;

revoke execute on function public.limpar_posicao_ao_trocar_categoria() from public, anon, authenticated;

drop trigger if exists limpar_posicao on produtos;
create trigger limpar_posicao
  before update of categoria_id on produtos
  for each row
  when (old.categoria_id is distinct from new.categoria_id)
  execute function public.limpar_posicao_ao_trocar_categoria();
