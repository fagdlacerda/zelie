// Cartão de produto do visual novo (foto em fundo gelo, nome, preço), usado na
// home e no "Combina com você" da página do produto.

import { esc, formatarPreco } from "../comum/formato.js";
import { precoDe } from "../comum/produto.js";
import { fotoDe } from "../loja/regras.js";

export function cartaoProduto(p) {
  const foto = fotoDe(p);
  const vs = (p.variacoes || []).filter((v) => v.estoque > 0);
  const precos = vs.length ? vs.map((v) => precoDe(p, v)) : [Number(p.preco)];
  const min = Math.min(...precos), max = Math.max(...precos);
  return `<a class="pp-card" href="produto.html?id=${p.id}">
      <span class="pp-card-foto">${foto ? `<img src="${esc(foto)}" alt="" loading="lazy">` : `<span class="pp-sem-foto">${esc(p.nome.charAt(0))}</span>`}</span>
      <span class="pp-card-nome">${esc(p.nome)}</span>
      <span class="pp-card-preco">${min === max ? "" : "a partir de "}${formatarPreco(min)}</span>
    </a>`;
}
