// Regras de exibição na loja: opções, fotos, estoque e preço.

import { esc, formatarPreco } from "../comum/formato.js";
import { ordenarVariacoes, precoDe, fotosDoProduto } from "../comum/produto.js";

// Opções escolhíveis = variações com tamanho ou cor.
export function opcoesDoProduto(p) {
  return ordenarVariacoes(p.variacoes).filter((v) => v.tamanho || v.cor);
}

// Fotos do produto (a 1ª é a principal). Se a opção escolhida tem foto, ela vem primeiro.
export function fotosDe(p, v) {
  const doProduto = fotosDoProduto(p);
  const lista = v && v.foto_url ? [v.foto_url, ...doProduto] : [...doProduto];
  if (!lista.length) {
    const comFoto = ordenarVariacoes(p.variacoes).find((x) => x.foto_url && x.estoque > 0);
    if (comFoto) lista.push(comFoto.foto_url);
  }
  return [...new Set(lista)];
}

export function fotoDe(p, v) {
  return fotosDe(p, v)[0] || null;
}

function estoqueTotal(p) {
  return (p.variacoes || []).reduce((soma, v) => soma + (v.estoque || 0), 0);
}

// Sem variação cadastrada = produto sem controle de estoque (sempre disponível).
export function temEstoque(p) {
  return (p.variacoes || []).length === 0 || estoqueTotal(p) > 0;
}

// Preços das opções que ainda têm estoque (para o "a partir de").
function faixaDePreco(p) {
  const vs = (p.variacoes || []).filter((v) => v.estoque > 0);
  const precos = vs.length ? vs.map((v) => precoDe(p, v)) : [Number(p.preco)];
  return { min: Math.min(...precos), max: Math.max(...precos) };
}

export function rotuloOpcoes(p, opcoes) {
  const temTamanho = opcoes.some((v) => v.tamanho);
  const temCor = opcoes.some((v) => v.cor);
  const nomeCor = p.rotulo_cor || "Cor";
  if (temTamanho && temCor) return `Tamanho · ${nomeCor}`;
  return temTamanho ? "Tamanho" : nomeCor;
}

export function htmlFoto(url, nome) {
  return url
    ? `<img src="${esc(url)}" alt="${esc(nome)}" loading="lazy">`
    : `<div class="sem-foto" aria-hidden="true">${esc(nome.charAt(0).toUpperCase())}</div>`;
}

export function htmlPreco(p) {
  const { min, max } = faixaDePreco(p);
  return min === max ? formatarPreco(min) : `<small>a partir de</small> ${formatarPreco(min)}`;
}
