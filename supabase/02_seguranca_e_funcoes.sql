-- =====================================================================
-- Zeliê — configuração do Supabase
-- Rode este arquivo no SQL Editor do Supabase DEPOIS do 01_tabelas.sql.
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


-- 6) Preço de custo (SÓ admin vê) ---------------------------------------
-- Fica numa tabela separada de propósito: a tabela produtos é pública
-- (qualquer visitante lê todas as colunas dela), então o custo não pode
-- morar lá.

create table if not exists custos (
  produto_id  int primary key references produtos(id) on delete cascade,
  preco_custo numeric(8, 2) not null check (preco_custo >= 0)
);
alter table custos enable row level security;

drop policy if exists "so admin" on custos;
create policy "so admin" on custos for all to authenticated
  using (public.is_admin()) with check (public.is_admin());


-- 7) Visibilidade, opções com preço/foto próprios ----------------------

-- produto escondido da loja (kit sem preço, item fora de linha...)
alter table produtos add column if not exists visivel boolean not null default true;
-- nome da 2ª opção na loja: "Cor" (padrão) ou "Fragrância", por exemplo
alter table produtos add column if not exists rotulo_cor text;

-- cada tamanho/cor pode ter preço e foto próprios (vazio = usa o do produto)
alter table variacoes add column if not exists preco numeric(8, 2) check (preco >= 0);
alter table variacoes add column if not exists foto_url text;

-- visitantes só veem produtos visíveis; admin vê todos
drop policy if exists "leitura publica" on produtos;
create policy "leitura publica" on produtos for select
  using (visivel or public.is_admin());

-- custo por tamanho/cor (vazio = usa o custo do produto). Só admin.
create table if not exists custos_variacoes (
  variacao_id int primary key references variacoes(id) on delete cascade,
  preco_custo numeric(8, 2) not null check (preco_custo >= 0)
);
alter table custos_variacoes enable row level security;
drop policy if exists "so admin" on custos_variacoes;
create policy "so admin" on custos_variacoes for all to authenticated
  using (public.is_admin()) with check (public.is_admin());


-- 8) Vendas ---------------------------------------------------------------

create table if not exists vendas (
  id              bigserial primary key,
  data            date not null default current_date,
  canal           text,     -- WhatsApp, Instagram, Presencial...
  forma_pagamento text,     -- Pix, Dinheiro, Cartão...
  cliente         text,
  observacao      text,
  cancelada       boolean not null default false,
  criado_em       timestamptz not null default now(),
  criado_por      uuid default auth.uid()
);

create table if not exists venda_itens (
  id             bigserial primary key,
  venda_id       bigint not null references vendas(id) on delete cascade,
  produto_id     int references produtos(id) on delete set null,
  variacao_id    int references variacoes(id) on delete set null,
  descricao      text not null,  -- nome do produto na hora da venda
  quantidade     int not null check (quantidade > 0),
  preco_unitario numeric(8, 2) not null check (preco_unitario >= 0),
  custo_unitario numeric(8, 2)   -- custo na hora da venda (para o lucro)
);

alter table vendas      enable row level security;
alter table venda_itens enable row level security;
drop policy if exists "so admin" on vendas;
create policy "so admin" on vendas for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists "so admin" on venda_itens;
create policy "so admin" on venda_itens for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Registra uma venda e dá baixa no estoque, tudo de uma vez (ou nada).
-- p_itens: [{"produto_id": 1, "variacao_id": 10, "quantidade": 2, "preco_unitario": 9.9}, ...]
create or replace function public.registrar_venda(
  p_itens jsonb,
  p_data date default current_date,
  p_canal text default null,
  p_forma_pagamento text default null,
  p_cliente text default null,
  p_observacao text default null
) returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  v_venda   bigint;
  v_item    jsonb;
  v_prod    produtos%rowtype;
  v_var     variacoes%rowtype;
  v_var_id  int;
  v_qtd     int;
  v_preco   numeric;
  v_custo   numeric;
  v_desc    text;
begin
  if not public.is_admin() then
    raise exception 'Sem permissão para registrar vendas.';
  end if;
  if p_itens is null or jsonb_array_length(p_itens) = 0 then
    raise exception 'A venda precisa de pelo menos um item.';
  end if;

  insert into vendas (data, canal, forma_pagamento, cliente, observacao)
  values (coalesce(p_data, current_date), p_canal, p_forma_pagamento, p_cliente, p_observacao)
  returning id into v_venda;

  for v_item in select * from jsonb_array_elements(p_itens) loop
    v_qtd := (v_item->>'quantidade')::int;
    if v_qtd is null or v_qtd <= 0 then
      raise exception 'Quantidade inválida.';
    end if;

    select * into v_prod from produtos where id = (v_item->>'produto_id')::int;
    if not found then
      raise exception 'Produto não encontrado.';
    end if;

    v_desc  := v_prod.nome;
    v_custo := (select preco_custo from custos where produto_id = v_prod.id);
    v_var_id := (v_item->>'variacao_id')::int;

    if v_var_id is not null then
      select * into v_var from variacoes
        where id = v_var_id and produto_id = v_prod.id
        for update;  -- trava a linha: duas vendas ao mesmo tempo não furam o estoque
      if not found then
        raise exception 'Opção não encontrada para %.', v_prod.nome;
      end if;
      if v_var.estoque < v_qtd then
        raise exception 'Estoque insuficiente: % tem só % unidade(s).',
          v_prod.nome || coalesce(' (' || nullif(concat_ws(' · ', v_var.tamanho, v_var.cor), '') || ')', ''),
          v_var.estoque;
      end if;
      update variacoes set estoque = estoque - v_qtd where id = v_var_id;
      v_desc  := v_desc || coalesce(' - ' || nullif(concat_ws(' · ', v_var.tamanho, v_var.cor), ''), '');
      v_custo := coalesce((select preco_custo from custos_variacoes where variacao_id = v_var_id), v_custo);
      v_preco := coalesce((v_item->>'preco_unitario')::numeric, v_var.preco, v_prod.preco);
    else
      if exists (select 1 from variacoes where produto_id = v_prod.id) then
        raise exception 'Escolha o tamanho/cor de %.', v_prod.nome;
      end if;
      v_preco := coalesce((v_item->>'preco_unitario')::numeric, v_prod.preco);
    end if;

    insert into venda_itens (venda_id, produto_id, variacao_id, descricao, quantidade, preco_unitario, custo_unitario)
    values (v_venda, v_prod.id, v_var_id, v_desc, v_qtd, v_preco, v_custo);
  end loop;

  return v_venda;
end;
$$;

-- Cancela uma venda e devolve os itens ao estoque.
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
  if not exists (select 1 from vendas where id = p_venda_id and not cancelada) then
    raise exception 'Venda não encontrada ou já cancelada.';
  end if;

  update variacoes v
     set estoque = v.estoque + i.quantidade
    from venda_itens i
   where i.venda_id = p_venda_id and i.variacao_id = v.id;

  update vendas set cancelada = true where id = p_venda_id;
end;
$$;

revoke execute on function public.registrar_venda(jsonb, date, text, text, text, text) from public, anon;
grant  execute on function public.registrar_venda(jsonb, date, text, text, text, text) to authenticated;
revoke execute on function public.cancelar_venda(bigint) from public, anon;
grant  execute on function public.cancelar_venda(bigint) to authenticated;


-- 9) Categorias novas ---------------------------------------------------

insert into categorias (nome) select 'Cuidados'   where not exists (select 1 from categorias where nome = 'Cuidados');
insert into categorias (nome) select 'Acessórios' where not exists (select 1 from categorias where nome = 'Acessórios');
insert into categorias (nome) select 'Perfumes'   where not exists (select 1 from categorias where nome = 'Perfumes');
insert into categorias (nome) select 'Kits'       where not exists (select 1 from categorias where nome = 'Kits');


-- 10) Várias fotos por produto -----------------------------------------
-- fotos[1] é a principal; foto_url continua existindo (= fotos[1]) por compatibilidade.

alter table produtos add column if not exists fotos text[] not null default '{}';
update produtos set fotos = array[foto_url]
 where foto_url is not null and cardinality(fotos) = 0;


-- 11) Segurança extra -----------------------------------------------------

-- Opções (tamanho/cor/estoque) de produtos escondidos também ficam escondidas
-- para visitantes. (Fica aqui no fim porque depende da coluna "visivel".)
drop policy if exists "leitura publica" on variacoes;
create policy "leitura publica" on variacoes for select
  using (
    public.is_admin()
    or exists (select 1 from produtos p where p.id = produto_id and p.visivel)
  );

-- Fotos: só imagens, de no máximo 5 MB (o painel já reduz antes de enviar).
update storage.buckets
   set file_size_limit = 5242880,
       allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
 where id = 'produtos';


-- 12) Tornar-se admin (rode SÓ esta parte, depois de criar seu usuário) --
-- No Supabase: Authentication > Users > Add user (e-mail + senha).
-- Depois troque o e-mail abaixo pelo seu e rode:
--
-- insert into admins (user_id)
-- select id from auth.users where email = 'SEU_EMAIL_AQUI';
