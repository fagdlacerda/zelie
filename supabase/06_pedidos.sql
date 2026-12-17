-- =====================================================================
-- Zeliê — pedidos pagos pelo site (passo 1: banco)
-- Rode DEPOIS do 04_ajustes.sql. Pode rodar de novo sem problema.
--
-- Ideia geral de segurança:
--   * O site (visitante) NÃO grava pedido direto. Quem grava é uma Edge
--     Function no servidor, que recalcula preço e frete pelo banco. Por isso
--     as tabelas de pedido não têm NENHUMA regra para o visitante.
--   * Admin vê e atualiza (enviado/entregue); visualizador só vê.
--   * A cliente só consegue consultar o STATUS do próprio pedido, pelo código
--     secreto (uuid) que ela recebe ao voltar do pagamento.
-- =====================================================================


-- 1) Peso para o frete ----------------------------------------------------
-- Cada categoria tem um peso padrão e quantas peças cabem numa caixa
-- (25x25x10 cm). Um produto pode ter peso próprio (vazio = usa o da categoria).

alter table categorias add column if not exists peso_g int check (peso_g > 0);
alter table categorias add column if not exists itens_por_caixa int check (itens_por_caixa > 0);
alter table produtos   add column if not exists peso_g int check (peso_g > 0);

-- valores iniciais (combinados em 17/12/2026; as donas ajustam depois).
-- Só preenche o que ainda está vazio, para não desfazer ajustes delas.
update categorias c set
  peso_g          = coalesce(c.peso_g, v.peso),
  itens_por_caixa = coalesce(c.itens_por_caixa, v.por_caixa)
from (values
  ('Pijamas',     350,  2),
  ('Roupas',      300,  2),
  ('Fitness',     250,  3),
  ('Kits',        500,  2),
  ('Body Splash', 320,  6),
  ('Cuidados',    150,  8),
  ('Fracionados',  80, 12),
  ('Perfumes',     60, 15),
  ('Maquiagem',    50, 20),
  ('Acessórios',   30, 30)
) as v(nome, peso, por_caixa)
where c.nome = v.nome;


-- 2) Pedidos ---------------------------------------------------------------

create table if not exists pedidos (
  id               bigserial primary key,
  codigo           uuid not null unique default gen_random_uuid(), -- vai para a InfinitePay (order_nsu) e para a cliente
  criado_em        timestamptz not null default now(),
  status           text not null default 'aguardando_pagamento'
                   check (status in ('aguardando_pagamento', 'pago', 'pago_sem_estoque',
                                     'enviado', 'entregue', 'cancelado', 'expirado')),

  -- cliente
  nome             text not null check (length(btrim(nome)) between 2 and 100),
  whatsapp         text not null check (whatsapp ~ '^[0-9]{10,13}$'),  -- só dígitos, com DDD
  aceita_novidades boolean not null default false,                       -- LGPD: só manda promoção se true

  -- entrega
  entrega          text not null check (entrega in ('local', 'correios')),
  cep              text not null check (cep ~ '^[0-9]{8}$'),
  endereco         text not null check (length(endereco) <= 300),       -- rua, número, complemento, bairro
  cidade           text not null,
  uf               text not null check (uf ~ '^[A-Z]{2}$'),
  frete_servico    text,              -- "Entrega Goiânia", "PAC", "SEDEX"...
  frete_prazo_dias int,
  presente         boolean not null default false,

  -- valores (calculados no servidor, nunca vindos do navegador)
  subtotal         numeric(10, 2) not null check (subtotal >= 0),
  frete            numeric(10, 2) not null check (frete >= 0),
  total            numeric(10, 2) not null check (total = subtotal + frete),

  -- pagamento (preenchido pela confirmação da InfinitePay)
  link_pagamento   text,
  pago_em          timestamptz,
  valor_pago       numeric(10, 2),
  metodo_pagamento text,               -- pix / credit_card
  parcelas         int,
  transacao_id     text unique,        -- identificador da transação na InfinitePay
  recibo_url       text,

  venda_id         bigint references vendas(id) on delete set null,  -- venda gerada quando pago
  observacao_loja  text                                               -- anotação interna das donas
);

create table if not exists pedido_itens (
  id             bigserial primary key,
  pedido_id      bigint not null references pedidos(id) on delete cascade,
  produto_id     int references produtos(id) on delete set null,
  variacao_id    int references variacoes(id) on delete set null,
  descricao      text not null,                         -- nome + opção na hora do pedido
  quantidade     int not null check (quantidade between 1 and 99),
  preco_unitario numeric(8, 2) not null check (preco_unitario >= 0)
);

create index if not exists pedidos_status_criado_idx    on pedidos (status, criado_em desc);
create index if not exists pedido_itens_pedido_id_idx   on pedido_itens (pedido_id);
create index if not exists pedido_itens_produto_id_idx  on pedido_itens (produto_id);
create index if not exists pedido_itens_variacao_id_idx on pedido_itens (variacao_id);
create index if not exists pedidos_venda_id_idx         on pedidos (venda_id);


-- 3) Quem acessa os pedidos --------------------------------------------------
-- Nenhuma regra para o visitante (anon): ele não lê nem grava nada aqui.
-- A Edge Function grava com a chave de servidor, que fica fora do site.

alter table pedidos      enable row level security;
alter table pedido_itens enable row level security;

drop policy if exists "painel le" on pedidos;
create policy "painel le" on pedidos for select to authenticated using (public.pode_ver());
drop policy if exists "admin altera" on pedidos;
create policy "admin altera" on pedidos for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "painel le" on pedido_itens;
create policy "painel le" on pedido_itens for select to authenticated using (public.pode_ver());

-- defesa extra: nem a API consegue apagar ou inserir por fora
revoke insert, delete, truncate on pedidos, pedido_itens from anon, authenticated;
revoke all on pedidos, pedido_itens from anon;


-- 4) Status para a cliente --------------------------------------------------
-- A página "pedido confirmado" consulta só isto. Sem o código (uuid aleatório,
-- impossível de adivinhar) não se descobre nada; e mesmo com ele, nenhum dado
-- pessoal sai daqui.

create or replace function public.status_pedido(p_codigo uuid)
returns table (status text, total numeric, entrega text, criado_em timestamptz)
language sql
stable
security definer
set search_path = public
as $$
  select p.status, p.total, p.entrega, p.criado_em
    from pedidos p
   where p.codigo = p_codigo;
$$;

revoke execute on function public.status_pedido(uuid) from public;
grant  execute on function public.status_pedido(uuid) to anon, authenticated;
