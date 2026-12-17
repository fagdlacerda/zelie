-- =====================================================================
-- Zeliê — verificação em duas etapas (2FA) obrigatória no painel
-- Rode DEPOIS do 04_ajustes.sql e SÓ DEPOIS que todas as contas do painel
-- (admins e visualizadores) tiverem cadastrado o app autenticador.
-- Pode rodar de novo sem problema.
--
-- O que muda: o banco só trata alguém como admin/visualizador se a sessão
-- passou pelo código do celular (no token do Supabase: aal = 'aal2').
-- Quem tiver só a senha não lê custos/vendas, não altera nada e não envia
-- fotos, mesmo chamando a API direto, sem passar pelo painel.
-- A loja (visitantes) não muda nada.
-- =====================================================================


-- "esta sessão passou pelo código do app autenticador?"
create or replace function public.sessao_2fa()
returns boolean
language sql
stable
set search_path = public
as $$
  select coalesce(auth.jwt() ->> 'aal', '') = 'aal2';
$$;

-- admin = está na tabela admins E passou pelo 2FA
-- (todas as regras de escrita, fotos, registrar_venda e cancelar_venda usam esta função)
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.sessao_2fa()
     and exists (select 1 from admins where user_id = auth.uid());
$$;

create or replace function public.pode_ver()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_admin()
      or (public.sessao_2fa()
          and exists (select 1 from visualizadores where user_id = auth.uid()));
$$;

create or replace function public.meu_papel()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select case
    when public.is_admin() then 'admin'
    when public.sessao_2fa()
     and exists (select 1 from visualizadores where user_id = auth.uid()) then 'visualizador'
  end;
$$;


-- ---------------------------------------------------------------------
-- Perdeu o celular? (rode SÓ esta parte, trocando o e-mail)
-- Apaga o app autenticador da pessoa; no próximo login o painel pede para
-- cadastrar de novo. Antes, confirme com a pessoa que é ela mesma.
--
-- delete from auth.mfa_factors
-- where user_id = (select id from auth.users where email = 'EMAIL_DA_PESSOA');
-- ---------------------------------------------------------------------
