-- Zeliê — tabelas do banco (rode primeiro; depois, 02_seguranca_e_funcoes.sql)

create table categorias(
    id serial primary key,
    nome text not null
);

create table produtos(
    id serial primary key,
    nome text not null,
    preco numeric(8, 2) not null,
    categoria_id int references categorias(id),
    foto_url text
);

create table variacoes(
    id serial primary key,
    produto_id int not null references produtos(id),
    tamanho text,
    cor text,
    estoque int not null default 0
);