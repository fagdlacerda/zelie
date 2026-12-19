// Categorias: ordem em que os produtos aparecem na loja. A 1ª posição é o produto
// grande da tela da categoria. Dá para arrastar (computador) ou usar os botões.
// Nada vai para a loja antes de clicar em "Salvar ordem".

import { salvarOrdemDaCategoria } from "../api/categorias.js";
import { esc } from "../comum/formato.js";
import { ordemDaLoja } from "../comum/produto.js";
import { toast } from "../comum/toast.js";
import { temEstoque } from "../loja/regras.js";
import { faixaPreco, fotoDoProduto } from "./calculos.js";
import { dados, carregar, podeEditar } from "./estado.js";
import { cartaoProduto } from "./produtos.js";
import { miniatura } from "./ui.js";

// ordens mexidas e ainda não salvas: categoria_id -> [ids]
const rascunhos = new Map();
let salvando = false;

const apareceNaLoja = (p) => p.visivel && Number(p.preco) > 0 && temEstoque(p);
const daCategoria = (id) => dados.produtos.filter((p) => p.categoria_id === id).sort(ordemDaLoja);
const iguais = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

const ordemSalva = (catId) => daCategoria(catId).filter(apareceNaLoja).map((p) => p.id);

// O rascunho acompanha os dados: sai quem esgotou ou mudou de categoria, entra quem é novo.
function ordemAtual(catId) {
  const salva = ordemSalva(catId);
  const rascunho = rascunhos.get(catId);
  if (!rascunho) return salva;
  const lista = rascunho.filter((id) => salva.includes(id));
  lista.push(...salva.filter((id) => !lista.includes(id)));
  return lista;
}

const mudou = (catId) => rascunhos.has(catId) && !iguais(ordemAtual(catId), ordemSalva(catId));

// Só grava posição até o último produto fora da ordem automática (mais novo primeiro):
// o resto continua automático, e produto novo entra nessa parte. O 1º fica sempre
// fixo: um produto novo não toma o lugar do grande que a dona escolheu.
export function idsParaGravar(lista) {
  let k = lista.length;
  while (k > 0 && (k === lista.length || lista[k - 1] > lista[k])) k--;
  return lista.slice(0, Math.max(k, 1));
}

// ---------- Desenho ----------

function cartaoOrdem(p, i, total) {
  return `<li class="ord-item ${i === 0 ? "ord-grande" : ""}" draggable="true" data-ordem="${p.id}">
      <span class="ord-foto">
        ${miniatura(fotoDoProduto(p), p.nome)}
        <span class="ord-numero">${i === 0 ? "1 · Grande" : i + 1}</span>
      </span>
      <button type="button" class="ord-nome" data-editar="${p.id}" title="Editar este produto">${esc(p.nome)}</button>
      <span class="ord-preco">${faixaPreco(p)}</span>
      <span class="ord-botoes">
        <button type="button" data-mover="-1" aria-label="Mover ${esc(p.nome)} para antes" ${i === 0 ? "disabled" : ""}>‹</button>
        <button type="button" data-mover="1" aria-label="Mover ${esc(p.nome)} para depois" ${i === total - 1 ? "disabled" : ""}>›</button>
        ${i === 0 ? "" : `<button type="button" class="ord-destacar" data-mover="inicio" aria-label="Deixar ${esc(p.nome)} grande">Deixar grande</button>`}
      </span>
    </li>`;
}

export function htmlProdutosDaCategoria(catId) {
  const todos = daCategoria(catId);
  if (!podeEditar()) return `<div class="grade-produtos">${todos.map(cartaoProduto).join("")}</div>`;

  const porId = new Map(todos.map((p) => [p.id, p]));
  const lista = ordemAtual(catId).map((id) => porId.get(id));
  const fora = todos.filter((p) => !apareceNaLoja(p));
  const pendente = mudou(catId);
  const temOrdem = todos.some((p) => p.posicao);
  return `
    ${lista.length ? `
    <div class="ord-cabecalho">
      <div>
        <span class="rotulo-pequeno">Ordem na loja</span>
        <p class="campo-ajuda">Arraste ou use os botões para mudar de lugar. O primeiro aparece grande (se a categoria tiver 5 produtos ou mais). Os que você não mexer vêm depois, do mais novo para o mais antigo.</p>
      </div>
      <div class="ord-acoes">
        ${pendente ? '<button type="button" class="link-acao" data-ordem-acao="desfazer">Desfazer</button>'
          : temOrdem ? '<button type="button" class="link-acao" data-ordem-acao="automatica">Voltar ao automático</button>' : ""}
        <button type="button" class="botao botao-principal" data-ordem-acao="salvar" ${pendente && !salvando ? "" : "disabled"}>${salvando ? "Salvando…" : "Salvar ordem"}</button>
      </div>
    </div>
    <ol class="ord-lista">${lista.map((p, i) => cartaoOrdem(p, i, lista.length)).join("")}</ol>` : ""}
    ${fora.length ? `
    <span class="rotulo-pequeno ord-titulo-fora">Não aparecem na loja agora (escondidos, sem preço ou esgotados)</span>
    <div class="grade-produtos">${fora.map(cartaoProduto).join("")}</div>` : ""}`;
}

// ---------- Ações ----------

async function salvar(catId, ids) {
  salvando = true;
  // quem tem posição mas está fora da loja agora guarda o lugar para quando voltar
  const gravar = [...ids];
  daCategoria(catId).filter((p) => p.posicao && !apareceNaLoja(p)).forEach((p) => {
    if (ids.length) gravar.splice(Math.min(p.posicao - 1, gravar.length), 0, p.id);
  });
  try {
    await salvarOrdemDaCategoria(catId, gravar);
    rascunhos.delete(catId);
    toast(ids.length ? "Ordem salva. A loja já mostra assim." : "A ordem voltou ao automático.");
  } catch (erro) {
    toast(`Erro: ${erro.message}`, "erro");
    return;
  } finally {
    salvando = false;
  }
  await carregar();
}

// elemento: onde htmlProdutosDaCategoria é desenhado; categoria(): id da aberta; redesenhar(): refaz a tela
export function configurarOrdem({ elemento, categoria, redesenhar }) {
  elemento.addEventListener("click", async (e) => {
    const catId = categoria();
    const acao = e.target.closest("[data-ordem-acao]")?.dataset.ordemAcao;
    if (acao && !salvando) {
      if (acao === "desfazer") { rascunhos.delete(catId); redesenhar(); }
      if (acao === "salvar" || acao === "automatica") {
        const espera = salvar(catId, acao === "salvar" ? idsParaGravar(ordemAtual(catId)) : []);
        redesenhar();      // mostra "Salvando…"
        await espera;
        redesenhar();
      }
      return;
    }
    const botao = e.target.closest("[data-mover]");
    if (!botao) return;
    const id = Number(botao.closest("[data-ordem]").dataset.ordem);
    const lista = ordemAtual(catId);
    const de = lista.indexOf(id);
    const para = botao.dataset.mover === "inicio" ? 0 : de + Number(botao.dataset.mover);
    if (para < 0 || para >= lista.length) return;
    lista.splice(para, 0, lista.splice(de, 1)[0]);
    rascunhos.set(catId, lista);
    redesenhar();
    // o teclado continua no mesmo produto
    const item = elemento.querySelector(`[data-ordem="${id}"]`);
    (item.querySelector(`[data-mover="${botao.dataset.mover}"]:not(:disabled)`) || item.querySelector("[data-mover]:not(:disabled)"))?.focus();
    if (botao.dataset.mover === "inicio") item.scrollIntoView({ block: "center", behavior: "smooth" });
  });

  // ---------- Arrastar (mouse) ----------
  let arrastado = null;

  elemento.addEventListener("dragstart", (e) => {
    arrastado = e.target.closest?.("[data-ordem]") || null;
    if (!arrastado) return;
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", arrastado.dataset.ordem);
    requestAnimationFrame(() => arrastado?.classList.add("arrastando"));
  });

  elemento.addEventListener("dragover", (e) => {
    if (!arrastado) return;
    e.preventDefault();
    const alvo = e.target.closest("[data-ordem]");
    elemento.querySelectorAll(".soltar-aqui").forEach((x) => { if (x !== alvo) x.classList.remove("soltar-aqui"); });
    if (alvo && alvo !== arrastado) alvo.classList.add("soltar-aqui");
  });

  // solta em cima de um produto: fica no lugar dele, e os outros andam
  elemento.addEventListener("drop", (e) => {
    if (!arrastado) return;
    e.preventDefault();
    const alvo = e.target.closest("[data-ordem]");
    const id = Number(arrastado.dataset.ordem);
    if (!alvo || alvo === arrastado) return;
    const catId = categoria();
    const lista = ordemAtual(catId);
    const para = lista.indexOf(Number(alvo.dataset.ordem));
    lista.splice(lista.indexOf(id), 1);
    lista.splice(para, 0, id);
    rascunhos.set(catId, lista);
    arrastado = null;
    redesenhar();
  });

  elemento.addEventListener("dragend", () => {
    arrastado = null;
    elemento.querySelectorAll(".arrastando, .soltar-aqui").forEach((x) => x.classList.remove("arrastando", "soltar-aqui"));
  });

  window.addEventListener("beforeunload", (e) => {
    if ([...rascunhos.keys()].some(mudou)) { e.preventDefault(); e.returnValue = ""; }
  });
}
