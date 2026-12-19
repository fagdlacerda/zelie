-- =====================================================================
-- Zeliê — FOTO POR ABA no bloco 1 da página inicial
-- Rode DEPOIS do 11_ordem_dos_produtos.sql. Pode rodar de novo sem problema.
--
-- Cada aba ("Body Splash", "Maquiagem"...) pode ter a sua foto: quando a
-- cliente troca de aba, a foto ao lado troca junto. Aba sem foto (vazio)
-- continua usando a foto do bloco. Só acrescenta colunas: nada do que as donas
-- já montaram muda. As regras de acesso (RLS) da tabela já valem para elas.
-- =====================================================================

alter table pagina_inicial_abas
  add column if not exists foto_url             text,
  add column if not exists foto_posicao         text not null default '50% 50%',
  add column if not exists foto_posicao_celular text not null default '50% 50%';

-- mesmos limites dos blocos (08, 09 e 10)
alter table pagina_inicial_abas drop constraint if exists pagina_inicial_abas_foto_url_check;
alter table pagina_inicial_abas add constraint pagina_inicial_abas_foto_url_check
  check (length(foto_url) <= 500);
alter table pagina_inicial_abas drop constraint if exists pagina_inicial_abas_foto_posicao_check;
alter table pagina_inicial_abas add constraint pagina_inicial_abas_foto_posicao_check
  check (foto_posicao ~ '^(100|[0-9]{1,2})% (100|[0-9]{1,2})%$');
alter table pagina_inicial_abas drop constraint if exists pagina_inicial_abas_foto_posicao_celular_check;
alter table pagina_inicial_abas add constraint pagina_inicial_abas_foto_posicao_celular_check
  check (foto_posicao_celular ~ '^(100|[0-9]{1,2})% (100|[0-9]{1,2})%$');

-- a função de salvar grava também a foto de cada aba (o resto é igual ao 10)
create or replace function public.salvar_bloco_inicial(p_bloco int, p_textos jsonb, p_abas jsonb, p_produtos jsonb)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_aba jsonb;
  v_pos int;
  v_aba_id bigint;
begin
  if not public.is_admin() then
    raise exception 'Só quem é admin pode alterar a página inicial.';
  end if;

  update pagina_inicial_blocos set
    sobre              = coalesce(p_textos->>'sobre', ''),
    titulo             = coalesce(p_textos->>'titulo', ''),
    frase              = coalesce(p_textos->>'frase', ''),
    botao_texto        = coalesce(p_textos->>'botao_texto', ''),
    botao_categoria_id = nullif(p_textos->>'botao_categoria_id', '')::int,
    foto_url           = nullif(p_textos->>'foto_url', ''),
    foto_posicao       = coalesce(nullif(p_textos->>'foto_posicao', ''), '50% 50%'),
    foto_posicao_celular = coalesce(nullif(p_textos->>'foto_posicao_celular', ''), '50% 50%'),
    atualizado_em      = now()
  where id = p_bloco;
  if not found then
    raise exception 'Bloco % não existe.', p_bloco;
  end if;

  delete from pagina_inicial_produtos where bloco_id = p_bloco;
  delete from pagina_inicial_abas     where bloco_id = p_bloco;

  for v_aba, v_pos in select a.valor, a.ordem from jsonb_array_elements(coalesce(p_abas, '[]')) with ordinality as a(valor, ordem) loop
    insert into pagina_inicial_abas (bloco_id, nome, categoria_id, posicao, foto_url, foto_posicao, foto_posicao_celular)
    values (p_bloco, v_aba->>'nome', nullif(v_aba->>'categoria_id', '')::int, v_pos,
            nullif(v_aba->>'foto_url', ''),
            coalesce(nullif(v_aba->>'foto_posicao', ''), '50% 50%'),
            coalesce(nullif(v_aba->>'foto_posicao_celular', ''), '50% 50%'))
    returning id into v_aba_id;

    insert into pagina_inicial_produtos (bloco_id, aba_id, produto_id, posicao)
    select p_bloco, v_aba_id, p.valor::int, p.ordem
    from jsonb_array_elements_text(coalesce(v_aba->'produtos', '[]')) with ordinality as p(valor, ordem);
  end loop;

  insert into pagina_inicial_produtos (bloco_id, produto_id, posicao)
  select p_bloco, p.valor::int, p.ordem
  from jsonb_array_elements_text(coalesce(p_produtos, '[]')) with ordinality as p(valor, ordem);
end;
$$;

revoke execute on function public.salvar_bloco_inicial(int, jsonb, jsonb, jsonb) from public, anon;
grant  execute on function public.salvar_bloco_inicial(int, jsonb, jsonb, jsonb) to authenticated;
