// Contas do painel: custo, lucro, margem, estoque e faixa de preço.

import { formatarPreco } from "../comum/formato.js";
import { ordenarVariacoes, rotuloVariacao, precoDe, fotosDoProduto } from "../comum/produto.js";
import { dados } from "./estado.js";

// Custo da opção (se tiver um próprio) ou o custo padrão do produto.
export function custoDe(p, v) {
  if (v && dados.custosVariacao.has(v.id)) return dados.custosVariacao.get(v.id);
  return dados.custosProduto.has(p.id) ? dados.custosProduto.get(p.id) : null;
}

// null = produto sem opções (não controla estoque)
export function estoqueTotal(p) {
  if (!p.variacoes || p.variacoes.length === 0) return null;
  return p.variacoes.reduce((s, v) => s + (v.estoque || 0), 0);
}

export function calcularLucro(preco, custo) {
  if (!(preco > 0) || custo === null || custo === undefined || isNaN(custo)) return null;
  const lucro = preco - custo;
  return { lucro, margem: (lucro / preco) * 100 };
}

export function classeMargem(margem) {
  if (margem === null || margem === undefined) return "";
  if (margem < 20) return "margem-baixa";
  if (margem < 40) return "margem-media";
  return "margem-boa";
}

export function resumoEstoque(p) {
  const vs = ordenarVariacoes(p.variacoes);
  if (vs.length === 0) return "sem controle de estoque";
  return vs.map((v) => `${rotuloVariacao(v) || "un."}: ${v.estoque}`).join(" · ");
}

export function faixaPreco(p) {
  const precos = (p.variacoes || []).length ? p.variacoes.map((v) => precoDe(p, v)) : [Number(p.preco)];
  const min = Math.min(...precos), max = Math.max(...precos);
  if (!(max > 0)) return "sem preço";
  return min === max ? formatarPreco(min) : `${formatarPreco(min)} a ${formatarPreco(max)}`;
}

// Foto para listas: a principal do produto ou, se não tiver, a de alguma opção.
export function fotoDoProduto(p) {
  return fotosDoProduto(p)[0] || (p.variacoes || []).map((v) => v.foto_url).find(Boolean) || null;
}

// Marcas já usadas nos produtos, em ordem alfabética.
export function marcas() {
  return [...new Set(dados.produtos.map((p) => p.marca).filter(Boolean))].sort((a, b) => a.localeCompare(b, "pt-BR"));
}
