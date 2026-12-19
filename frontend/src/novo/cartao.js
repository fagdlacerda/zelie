// Cartão de produto do visual novo (foto em fundo gelo, nome, preço), usado na home,
// no "Combina com você" da página do produto e na tela de categoria.

import { esc, formatarPreco } from "../comum/formato.js";
import { faixaDePreco, fotoDe } from "../loja/regras.js";

// detalhe: linha pequena embaixo do preço ("P · M"); grande: foto em destaque (categoria)
export function cartaoProduto(p, { detalhe = "", grande = false } = {}) {
  const foto = fotoDe(p);
  const { min, max } = faixaDePreco(p);
  return `<a class="pp-card${grande ? " pp-card-grande" : ""}" href="produto.html?id=${p.id}">
      <span class="pp-card-foto">${foto ? `<img src="${esc(foto)}" alt="" loading="${grande ? "eager" : "lazy"}">` : `<span class="pp-sem-foto">${esc(p.nome.charAt(0))}</span>`}</span>
      <span class="pp-card-nome">${esc(p.nome)}</span>
      <span class="pp-card-preco">${min === max ? "" : "a partir de "}${formatarPreco(min)}</span>
      ${detalhe ? `<span class="pp-card-detalhe">${esc(detalhe)}</span>` : ""}
    </a>`;
}
