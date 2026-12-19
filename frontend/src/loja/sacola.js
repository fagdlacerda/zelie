// A sacola ligada ao catálogo: itens com preço e estoque atuais, quantidade e
// remover. Usada pela gaveta (novo/gaveta.js) e pela página de compra (pagamento.html).
// O que fica no navegador é só { p: produto_id, v: variacao_id | null, q: quantidade }.

import { esc, formatarPreco } from "../comum/formato.js";
import { rotuloVariacao, precoDe } from "../comum/produto.js";
import { atualizarContador } from "../novo/cabecalho.js";
import { fotoDe, htmlFoto, temEstoque } from "./regras.js";
import { lerSacola, gravarSacola } from "./sacola-guardada.js";

let sacola = lerSacola();
let produtos = null;   // null = o catálogo ainda está carregando

export const sacolaPronta = () => produtos !== null;

// só o que aparece na loja pode ser comprado (com preço e estoque)
export function definirProdutos(lista) {
  produtos = lista.filter((p) => Number(p.preco) > 0 && temEstoque(p));
}

function salvar() {
  gravarSacola(sacola);
  atualizarContador();
}

// Liga cada item ao produto atual: [{ item, produto, variacao, qtd }]
export function itensDaSacola() {
  return sacola.map((item) => {
    const produto = (produtos || []).find((p) => p.id === item.p);
    // guardado sem opção, mas o produto tem uma variação só (estoque): usa ela
    if (produto && item.v === null && (produto.variacoes || []).length === 1) item.v = produto.variacoes[0].id;
    const variacao = produto && item.v ? produto.variacoes.find((v) => v.id === item.v) : null;
    return { item, produto, variacao, qtd: item.q };
  }).filter((x) => x.produto && (x.item.v === null || x.variacao));
}

// Lê de novo o navegador (pode ter mudado em outra página), tira o que esgotou e
// ajusta as quantidades ao estoque. Devolve true se algo precisou mudar.
export function recarregarSacola() {
  sacola = lerSacola();
  if (!produtos) return false;
  const quantos = (s) => s.map((i) => `${i.p}:${i.q}`).join();
  const antes = quantos(sacola);
  sacola = itensDaSacola()
    .map(({ item, variacao }) => ({ ...item, q: variacao ? Math.min(item.q, variacao.estoque) : item.q }))
    .filter((item) => item.q > 0);
  salvar();
  return quantos(sacola) !== antes;
}

export const totalDosProdutos = (itens = itensDaSacola()) =>
  itens.reduce((s, x) => s + precoDe(x.produto, x.variacao) * x.qtd, 0);

// "G" sozinho fica solto embaixo do nome: tamanho de roupa vira "Tamanho G"
export function textoDaOpcao(variacao) {
  const texto = (variacao && rotuloVariacao(variacao)) || "";
  return /^(\d{1,2}|PP|P|M|G{1,3}|U|Único)\b(?!\s*(ml|g|un))/i.test(texto) ? `Tamanho ${texto}` : texto;
}

const limiteDe = (variacao) => (variacao ? variacao.estoque : 99);

export function htmlItens(itens) {
  return itens.map(({ produto, variacao, qtd, item }) => {
    const preco = precoDe(produto, variacao);
    const opcao = textoDaOpcao(variacao);
    const nome = esc(produto.nome);
    return `
      <div class="sc-item" data-item="${item.p}:${item.v ?? ""}">
        <a class="sc-foto" href="produto.html?id=${produto.id}" tabindex="-1" aria-hidden="true">${htmlFoto(fotoDe(produto, variacao), "")}</a>
        <div class="sc-info">
          <div class="sc-linha"><a class="sc-nome" href="produto.html?id=${produto.id}">${nome}</a><span class="sc-total">${formatarPreco(preco * qtd)}</span></div>
          ${opcao ? `<span class="sc-meta">${esc(opcao)}</span>` : ""}
          ${qtd > 1 ? `<span class="sc-meta">${formatarPreco(preco)} cada</span>` : ""}
          <div class="sc-acoes">
            <div class="sc-qtd">
              <button type="button" data-acao="menos" aria-label="Diminuir quantidade de ${nome}" ${qtd <= 1 ? "disabled" : ""}>−</button>
              <span aria-live="polite">${qtd}</span>
              <button type="button" data-acao="mais" aria-label="Aumentar quantidade de ${nome}" ${qtd >= limiteDe(variacao) ? "disabled" : ""}>+</button>
            </div>
            <button type="button" class="sc-remover" data-acao="remover" aria-label="Remover ${nome}">Remover</button>
          </div>
          ${variacao && qtd >= variacao.estoque ? `<span class="sc-meta">${variacao.estoque === 1 ? "Última unidade" : `Só temos ${variacao.estoque} unidades`}</span>` : ""}
        </div>
      </div>`;
  }).join("");
}

// Clique em − + ou Remover dentro de `lista`: muda a sacola, chama redesenhar() e
// devolve true. Devolve false se o clique não era em um desses botões.
export function cliqueNosItens(e, lista, redesenhar) {
  const botao = e.target.closest("[data-acao]");
  const linha = e.target.closest("[data-item]");
  if (!botao || !linha) return false;
  const { acao } = botao.dataset;
  const chave = linha.dataset.item;
  const dados = itensDaSacola().find(({ item }) => `${item.p}:${item.v ?? ""}` === chave);
  if (!dados) return true;
  const { item, variacao } = dados;
  if (acao === "mais") item.q = Math.min(item.q + 1, limiteDe(variacao));
  if (acao === "menos") item.q = Math.max(item.q - 1, 1);
  if (acao === "remover") sacola = sacola.filter((i) => i !== item);
  salvar();
  redesenhar();
  // a lista foi refeita: devolve o foco para o mesmo botão (teclado e leitor de tela)
  const nova = [...lista.querySelectorAll("[data-item]")].find((l) => l.dataset.item === chave);
  const alvo = nova?.querySelector(`[data-acao="${acao}"]:not(:disabled)`) ?? nova?.querySelector("[data-acao]:not(:disabled)");
  alvo?.focus();
  return true;
}
