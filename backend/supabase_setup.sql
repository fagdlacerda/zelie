-- =====================================================================
-- Zeliê — configuração do Supabase
-- Rode este arquivo no SQL Editor do Supabase DEPOIS do schema.sql.
-- Pode rodar de novo sem problema: ele não duplica nada.
-- =====================================================================

-- 1) Ajustes nas tabelas ------------------------------------------------

-- descrição opcional do produto (aparece na vitrine)
alter table produtos add column if not exists descricao text;

-- apagar um produto apaga junto as variações dele
alter table variacoes drop constraint if exists variacoes_produto_id_fkey;
alter table variacoes add constraint variacoes_produto_id_fkey
  foreign key (produto_id) references produtos(id) on delete cascade;


-- 2) Quem é administrador ----------------------------------------------

-- só os usuários listados aqui podem cadastrar/editar/excluir
create table if not exists admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table admins enable row level security;  -- ninguém lê essa tabela pela API

-- função usada pelas regras abaixo: "quem está logado é admin?"
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from admins where user_id = auth.uid());
$$;


-- 3) Regras de acesso (RLS) --------------------------------------------
-- Qualquer visitante pode LER o catálogo; só admin pode ESCREVER.

alter table categorias enable row level security;
alter table produtos   enable row level security;
alter table variacoes  enable row level security;

drop policy if exists "leitura publica" on categorias;
create policy "leitura publica" on categorias for select using (true);
drop policy if exists "admin escreve" on categorias;
create policy "admin escreve" on categorias for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "leitura publica" on produtos;
create policy "leitura publica" on produtos for select using (true);
drop policy if exists "admin escreve" on produtos;
create policy "admin escreve" on produtos for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "leitura publica" on variacoes;
create policy "leitura publica" on variacoes for select using (true);
drop policy if exists "admin escreve" on variacoes;
create policy "admin escreve" on variacoes for all to authenticated
  using (public.is_admin()) with check (public.is_admin());


-- 4) Fotos dos produtos (Storage) --------------------------------------

insert into storage.buckets (id, name, public)
values ('produtos', 'produtos', true)
on conflict (id) do nothing;

-- (o bucket é público: qualquer um vê a foto pela URL; esta regra é para o
--  painel listar/apagar arquivos, o que o Storage exige junto com o delete)
drop policy if exists "admin le fotos" on storage.objects;
create policy "admin le fotos" on storage.objects for select to authenticated
  using (bucket_id = 'produtos' and public.is_admin());

drop policy if exists "admin envia fotos" on storage.objects;
create policy "admin envia fotos" on storage.objects for insert to authenticated
  with check (bucket_id = 'produtos' and public.is_admin());

drop policy if exists "admin altera fotos" on storage.objects;
create policy "admin altera fotos" on storage.objects for update to authenticated
  using (bucket_id = 'produtos' and public.is_admin());

drop policy if exists "admin apaga fotos" on storage.objects;
create policy "admin apaga fotos" on storage.objects for delete to authenticated
  using (bucket_id = 'produtos' and public.is_admin());


-- 5) Categorias iniciais -----------------------------------------------

insert into categorias (nome)
select 'Roupas' where not exists (select 1 from categorias where nome = 'Roupas');
insert into categorias (nome)
select 'Maquiagem' where not exists (select 1 from categorias where nome = 'Maquiagem');


-- 6) Tornar-se admin (rode SÓ esta parte, depois de criar seu usuário) --
-- No Supabase: Authentication > Users > Add user (e-mail + senha).
-- Depois troque o e-mail abaixo pelo seu e rode:
--
-- insert into admins (user_id)
-- select id from auth.users where email = 'SEU_EMAIL_AQUI';
