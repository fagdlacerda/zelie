-- =====================================================================
-- Zeliê — POSIÇÃO DA FOTO NO CELULAR, separada da do computador
-- Rode DEPOIS do 09_posicao_da_foto.sql. Pode rodar de novo sem problema.
--
-- O recorte no celular é diferente (mais alto); as donas escolhem cada um
-- separado no painel. foto_posicao continua sendo a do computador.
-- =====================================================================

alter table pagina_inicial_blocos
  add column if not exists foto_posicao_celular text not null default '50% 50%';

-- começa igual à do computador, para não mudar o que já foi escolhido
update pagina_inicial_blocos set foto_posicao_celular = foto_posicao where foto_posicao_celular = '50% 50%';

alter table pagina_inicial_blocos drop constraint if exists pagina_inicial_blocos_foto_posicao_celular_check;
alter table pagina_inicial_blocos add constraint pagina_inicial_blocos_foto_posicao_celular_check
  check (foto_posicao_celular ~ '^(100|[0-9]{1,2})% (100|[0-9]{1,2})%$');

-- a função de salvar grava as duas posições (o resto é igual ao 09)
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
    insert into pagina_inicial_abas (bloco_id, nome, categoria_id, posicao)
    values (p_bloco, v_aba->>'nome', nullif(v_aba->>'categoria_id', '')::int, v_pos)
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
