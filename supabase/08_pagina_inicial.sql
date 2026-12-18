-- =====================================================================
-- Zeliê — PÁGINA INICIAL editável pelo painel (desenho 13 em docs/design)
-- Rode DEPOIS do 07_confirmar_pagamento.sql. Pode rodar de novo sem problema
-- (não apaga o que as donas já escolheram).
--
-- A home tem 3 blocos fixos (foto de um lado, produtos do outro). Para cada
-- bloco as donas escolhem: textos, foto, para qual categoria o botão leva e os
-- produtos, UM POR UM, na ordem. O bloco 1 tem abas (cada aba com seus produtos).
--
-- Segurança: igual às categorias. Todo mundo LÊ (a loja precisa mostrar);
-- só admin ALTERA. As fotos vão para o bucket "produtos" (pasta inicio/), que
-- já aceita envio só de admin. Nenhuma informação sensível fica aqui.
-- =====================================================================


-- 1) Tabelas ---------------------------------------------------------------

create table if not exists pagina_inicial_blocos (
  id                 int primary key check (id between 1 and 3),   -- ordem na página
  sobre              text not null default '' check (length(sobre) <= 80),
  titulo             text not null default '' check (length(titulo) <= 120),
  frase              text not null default '' check (length(frase) <= 400),
  botao_texto        text not null default '' check (length(botao_texto) <= 60),
  botao_categoria_id int references categorias(id) on delete set null,
  foto_url           text check (length(foto_url) <= 500),
  com_abas           boolean not null default false,
  atualizado_em      timestamptz not null default now()
);

create table if not exists pagina_inicial_abas (
  id           bigint generated always as identity primary key,
  bloco_id     int not null references pagina_inicial_blocos(id) on delete cascade,
  nome         text not null check (length(nome) between 1 and 40),
  categoria_id int references categorias(id) on delete set null,   -- "Descubra a seleção de ..."
  posicao      int not null default 0
);

create table if not exists pagina_inicial_produtos (
  id         bigint generated always as identity primary key,
  bloco_id   int not null references pagina_inicial_blocos(id) on delete cascade,
  aba_id     bigint references pagina_inicial_abas(id) on delete cascade, -- vazio = bloco sem abas
  produto_id int not null references produtos(id) on delete cascade,      -- produto excluído some daqui
  posicao    int not null default 0
);

-- índices nas chaves estrangeiras (o Security Advisor pede)
create index if not exists pagina_inicial_abas_bloco_idx       on pagina_inicial_abas(bloco_id);
create index if not exists pagina_inicial_abas_categoria_idx   on pagina_inicial_abas(categoria_id);
create index if not exists pagina_inicial_blocos_categoria_idx on pagina_inicial_blocos(botao_categoria_id);
create index if not exists pagina_inicial_produtos_bloco_idx   on pagina_inicial_produtos(bloco_id);
create index if not exists pagina_inicial_produtos_aba_idx     on pagina_inicial_produtos(aba_id);
create index if not exists pagina_inicial_produtos_produto_idx on pagina_inicial_produtos(produto_id);


-- 2) Regras (RLS): todos leem, só admin altera --------------------------------

alter table pagina_inicial_blocos   enable row level security;
alter table pagina_inicial_abas     enable row level security;
alter table pagina_inicial_produtos enable row level security;

drop policy if exists "leitura publica" on pagina_inicial_blocos;
create policy "leitura publica" on pagina_inicial_blocos for select using (true);
drop policy if exists "admin escreve" on pagina_inicial_blocos;
create policy "admin escreve" on pagina_inicial_blocos for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "leitura publica" on pagina_inicial_abas;
create policy "leitura publica" on pagina_inicial_abas for select using (true);
drop policy if exists "admin escreve" on pagina_inicial_abas;
create policy "admin escreve" on pagina_inicial_abas for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "leitura publica" on pagina_inicial_produtos;
create policy "leitura publica" on pagina_inicial_produtos for select using (true);
drop policy if exists "admin escreve" on pagina_inicial_produtos;
create policy "admin escreve" on pagina_inicial_produtos for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- o visitante só lê
revoke insert, update, delete, truncate on pagina_inicial_blocos, pagina_inicial_abas, pagina_inicial_produtos from anon;


-- 3) Salvar um bloco de uma vez (tudo ou nada) --------------------------------
-- O painel manda o bloco inteiro; a função troca textos, abas e produtos numa
-- transação só, para a home nunca ficar pela metade.
-- SECURITY INVOKER: roda com as permissões de quem chamou (as regras acima
-- continuam valendo; quem não é admin não consegue alterar nada).
--
-- p_textos:   {"sobre","titulo","frase","botao_texto","botao_categoria_id","foto_url"}
-- p_abas:     [{"nome": "Pijamas", "categoria_id": 3, "produtos": [12, 40, 7]}, ...]
-- p_produtos: [12, 40, 7]   (blocos sem abas)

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


-- 4) Conteúdo inicial (o mesmo que a home mostra hoje) -------------------------
-- Só preenche se ainda não existir: rodar de novo não desfaz as escolhas.

insert into pagina_inicial_blocos (id, sobre, titulo, frase, botao_texto, botao_categoria_id, com_abas)
select v.id, v.sobre, v.titulo, v.frase, v.botao, (select id from categorias where nome = v.cat), v.abas
from (values
  (1, 'Natal Zeliê', 'Coleção de Natal', '', 'Descubra', 'Kits', true),
  (2, 'Edição de fim de ano', 'Presentes prontos',
      'Kits montados com carinho, já com embalagem para presente. É só escolher: a gente embala e entrega.',
      'Descubra os kits', 'Kits', false),
  (3, 'Para as festas', 'Maquiagem da estação', 'Brilho, cor e cuidado para as noites de fim de ano.',
      'Ver toda a maquiagem', 'Maquiagem', false)
) as v(id, sobre, titulo, frase, botao, cat, abas)
on conflict (id) do nothing;

-- produtos que podem aparecer: visíveis, com preço, foto e estoque (mais novos primeiro)
create temporary view vitrine_inicial as
select p.id, p.categoria_id
from produtos p
where p.visivel and p.preco > 0 and coalesce(p.foto_url, '') <> ''
  and exists (select 1 from variacoes v where v.produto_id = p.id and v.estoque > 0);

do $$
declare
  v_aba_id bigint;
  r record;
begin
  -- abas do bloco 1 (só se o bloco ainda não tem nenhuma)
  if not exists (select 1 from pagina_inicial_abas where bloco_id = 1) then
    for r in select * from (values (1, 'Pijamas'), (2, 'Cuidados'), (3, 'Maquiagem')) as a(pos, nome) loop
      insert into pagina_inicial_abas (bloco_id, nome, categoria_id, posicao)
      values (1, r.nome, (select id from categorias where nome = r.nome), r.pos)
      returning id into v_aba_id;
      insert into pagina_inicial_produtos (bloco_id, aba_id, produto_id, posicao)
      select 1, v_aba_id, x.id, row_number() over (order by x.id desc)
      from (select vi.id from vitrine_inicial vi join categorias c on c.id = vi.categoria_id
            where c.nome = r.nome order by vi.id desc limit 4) x;
    end loop;
  end if;

  -- blocos 2 (Kits) e 3 (Maquiagem): 3 produtos cada
  for r in select * from (values (2, 'Kits'), (3, 'Maquiagem')) as b(bloco, cat) loop
    if not exists (select 1 from pagina_inicial_produtos where bloco_id = r.bloco) then
      insert into pagina_inicial_produtos (bloco_id, produto_id, posicao)
      select r.bloco, x.id, row_number() over (order by x.id desc)
      from (select vi.id from vitrine_inicial vi join categorias c on c.id = vi.categoria_id
            where c.nome = r.cat order by vi.id desc limit 3) x;
    end if;
  end loop;
end $$;

drop view if exists vitrine_inicial;
