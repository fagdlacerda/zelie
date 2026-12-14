// Catálogo: filtros (categoria e tamanho) e grade de produtos.

import { esc } from "../comum/formato.js";
import { compararTamanhos } from "../comum/produto.js";
import { estado } from "./estado.js";
import { opcoesDoProduto, fotoDe, htmlFoto, htmlPreco } from "./regras.js";
import { abrirProduto } from "./produto.js";

const grade = document.getElementById("grade");

export function mostrarAvisoNaGrade(html) {
  grade.innerHTML = `<p class="aviso">${html}</p>`;
}

function produtosDaCategoria() {
  return estado.categoria === null
    ? estado.produtos
    : estado.produtos.filter((p) => p.categoria_id === estado.categoria);
}

function produtosFiltrados() {
  let lista = produtosDaCategoria();
  if (estado.tamanho) {
    lista = lista.filter((p) =>
      (p.variacoes || []).some((v) => v.tamanho === estado.tamanho && v.estoque > 0)
    );
  }
  return lista;
}

export function renderizarFiltros() {
  const elCats = document.getElementById("filtro-categorias");
  const usadas = new Set(estado.produtos.map((p) => p.categoria_id));
  const cats = estado.categorias.filter((c) => usadas.has(c.id));

  elCats.innerHTML =
    `<button class="chip ${estado.categoria === null ? "ativo" : ""}" data-categoria="">Tudo</button>` +
    cats.map((c) =>
      `<button class="chip ${estado.categoria === c.id ? "ativo" : ""}" data-categoria="${c.id}">${esc(c.nome)}</button>`
    ).join("");

  // filtro de tamanho só aparece dentro de uma categoria (P/M não se mistura com 30ml)
  const tamanhos = new Set();
  if (estado.categoria !== null) {
    produtosDaCategoria().forEach((p) =>
      (p.variacoes || []).forEach((v) => { if (v.tamanho && v.estoque > 0) tamanhos.add(v.tamanho); })
    );
  }
  const lista = [...tamanhos].sort(compararTamanhos);
  if (estado.tamanho && !tamanhos.has(estado.tamanho)) estado.tamanho = null;

  const elTam = document.getElementById("filtro-tamanhos");
  elTam.hidden = lista.length < 2;
  elTam.innerHTML =
    '<span class="chips-rotulo">Tamanho</span>' +
    `<button class="chip chip-pequeno ${estado.tamanho === null ? "ativo" : ""}" data-tamanho="">Todos</button>` +
    lista.map((t) =>
      `<button class="chip chip-pequeno ${estado.tamanho === t ? "ativo" : ""}" data-tamanho="${esc(t)}">${esc(t)}</button>`
    ).join("");
}

export function renderizarGrade() {
  const lista = produtosFiltrados();
  if (estado.produtos.length === 0) {
    grade.innerHTML = '<p class="vazio">Novidades chegando em breve ✨</p>';
    return;
  }
  if (lista.length === 0) {
    grade.innerHTML = '<p class="vazio">Nenhum produto com esse filtro no momento.</p>';
    return;
  }
  grade.innerHTML = lista.map((p) => {
    const opcoes = opcoesDoProduto(p).filter((v) => v.estoque > 0);
    const resumo = opcoes.length > 1 ? `${opcoes.length} opções` : "";
    return `
      <button class="card" data-produto="${p.id}" type="button">
        <div class="card-foto">${htmlFoto(fotoDe(p), p.nome)}</div>
        <div class="card-info">
          <div class="card-categoria">${esc(p.categorias?.nome || "")}</div>
          <div class="card-nome">${esc(p.nome)}</div>
          <div class="card-preco">${htmlPreco(p)}</div>
          ${resumo ? `<div class="card-opcoes">${resumo}</div>` : ""}
        </div>
      </button>`;
  }).join("");
}

export function configurarCatalogo() {
  document.getElementById("filtro-categorias").addEventListener("click", (e) => {
    const botao = e.target.closest("[data-categoria]");
    if (!botao) return;
    estado.categoria = botao.dataset.categoria ? Number(botao.dataset.categoria) : null;
    estado.tamanho = null;
    renderizarFiltros();
    renderizarGrade();
  });

  document.getElementById("filtro-tamanhos").addEventListener("click", (e) => {
    const botao = e.target.closest("[data-tamanho]");
    if (!botao) return;
    estado.tamanho = botao.dataset.tamanho || null;
    renderizarFiltros();
    renderizarGrade();
  });

  grade.addEventListener("click", (e) => {
    const card = e.target.closest("[data-produto]");
    if (card) abrirProduto(Number(card.dataset.produto));
  });
}
