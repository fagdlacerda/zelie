-- =====================================================================
-- Zeliê — visualizadores do painel
-- Rode este arquivo no SQL Editor do Supabase DEPOIS do 02_seguranca_e_funcoes.sql.
-- Pode rodar de novo sem problema: ele não duplica nada.
--
-- Visualizador = entra no painel e vê TUDO (produtos escondidos, estoque,
-- custos, vendas), mas não consegue alterar nada.
-- Este arquivo só ACRESCENTA regras de leitura: as regras de escrita
-- continuam exigindo is_admin(), então nada muda para quem já é admin.
-- =====================================================================


-- 1) Quem é visualizador ------------------------------------------------

create table if not exists visualizadores (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table visualizadores enable row level security;  -- ninguém lê essa tabela pela API

-- "quem está logado pode VER o painel?" (admin ou visualizador)
create or replace function public.pode_ver()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_admin()
      or exists (select 1 from visualizadores where user_id = auth.uid());
$$;

-- papel de quem está logado: 'admin', 'visualizador' ou null (o painel usa isto)
create or replace function public.meu_papel()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select case
    when public.is_admin() then 'admin'
    when exists (select 1 from visualizadores where user_id = auth.uid()) then 'visualizador'
  end;
$$;


-- 2) Regras de LEITURA para visualizadores ------------------------------
-- No Postgres, várias regras para a mesma tabela se somam com "OU":
-- estas só liberam o SELECT; INSERT/UPDATE/DELETE continuam só para admin.

drop policy if exists "visualizador le" on produtos;
create policy "visualizador le" on produtos for select to authenticated
  using (public.pode_ver());

drop policy if exists "visualizador le" on variacoes;
create policy "visualizador le" on variacoes for select to authenticated
  using (public.pode_ver());

drop policy if exists "visualizador le" on custos;
create policy "visualizador le" on custos for select to authenticated
  using (public.pode_ver());

drop policy if exists "visualizador le" on custos_variacoes;
create policy "visualizador le" on custos_variacoes for select to authenticated
  using (public.pode_ver());

drop policy if exists "visualizador le" on vendas;
create policy "visualizador le" on vendas for select to authenticated
  using (public.pode_ver());

drop policy if exists "visualizador le" on venda_itens;
create policy "visualizador le" on venda_itens for select to authenticated
  using (public.pode_ver());


-- 3) Tornar alguém visualizador (rode SÓ esta parte, depois de criar o usuário) --
-- No Supabase: Authentication > Users > Add user (e-mail + senha).
-- Depois troque o e-mail abaixo e rode:
--
-- insert into visualizadores (user_id)
-- select id from auth.users where email = 'EMAIL_DA_PESSOA';
--
-- Para tirar o acesso:
-- delete from visualizadores
-- where user_id = (select id from auth.users where email = 'EMAIL_DA_PESSOA');
