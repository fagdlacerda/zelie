// Embrulho para presente na página de compra: quais produtos, em quantos
// embrulhos e um recado. Cobrado por embrulho; o servidor refaz esta conta
// (supabase/functions/_compartilhado/pedido.ts, quantosEmbrulhos).
// A escolha fica no navegador para não se perder ao voltar do pagamento.

import { lerEmbrulho } from "../api/embrulho.js";
import { esc, formatarPreco } from "../comum/formato.js";
import { textoDaOpcao } from "../loja/sacola.js";

const CHAVE = "zelie-embrulho";
const MODOS = { junto: "Tudo junto", cada: "Um para cada", jeito: "Do meu jeito" };
const $ = (id) => document.getElementById(id);

let config = null;   // null = opção desligada pelas donas
let itens = [];      // [{ chave, p, v, nome, max }] da sacola
let aoMudar = () => {};
let escolha = { quer: false, qtds: {}, modo: "junto", quantos: 2, recado: "" };

const inteiro = (x, min, max) => Number.isInteger(x) && x >= min && x <= max;

function lerGuardada() {
  try {
    const g = JSON.parse(localStorage.getItem(CHAVE) || "null");
    if (!g || typeof g !== "object") return;
    escolha = {
      quer: g.quer === true,
      qtds: Object.fromEntries(Object.entries(g.qtds ?? {}).filter(([, q]) => inteiro(q, 0, 99))),
      modo: g.modo in MODOS ? g.modo : "junto",
      quantos: inteiro(g.quantos, 1, 99) ? g.quantos : 2,
      recado: typeof g.recado === "string" ? g.recado.slice(0, 500) : "",
    };
  } catch { /* sem storage */ }
}

function guardar() {
  try { localStorage.setItem(CHAVE, JSON.stringify(escolha)); } catch { /* sem storage */ }
}

// ---------- Contas ----------

const qtdDe = (i) => Math.min(escolha.qtds[i.chave] ?? 0, i.max);
const unidades = () => itens.reduce((s, i) => s + qtdDe(i), 0);
const minimo = () => Math.ceil(unidades() / config.max_itens);

function quantosNoModo(modo) {
  if (modo === "cada") return unidades();
  if (modo === "jeito") return Math.min(unidades(), Math.max(minimo(), escolha.quantos));
  return minimo();
}

const modoAtual = () => (unidades() > 1 ? escolha.modo : "junto");
const pedindo = () => Boolean(config && escolha.quer && itens.length);
const plural = (n) => `${n} ${n === 1 ? "embrulho" : "embrulhos"}`;

// -> { quantos, total, texto } ou null (não quer, ou ainda não marcou nada)
export function embrulhoAtual() {
  if (!pedindo() || !unidades()) return null;
  const quantos = quantosNoModo(modoAtual());
  return { quantos, total: Math.round(config.preco * 100) * quantos / 100, texto: `${plural(quantos)} para presente` };
}

// O que falta preencher, ou null. Serve para o pagamento e para o WhatsApp.
export function problemaDoEmbrulho() {
  if (!pedindo()) return null;
  if (!unidades()) return { texto: "Marque o que vai no embrulho para presente, ou desmarque a opção.", campo: $("embrulho-itens").querySelector("input") };
  if (modoAtual() === "jeito" && !escolha.recado.trim()) return { texto: "Conte como dividir os embrulhos.", campo: $("embrulho-recado") };
  return null;
}

// Para a função criar-pedido.
export function dadosDoEmbrulho() {
  if (!embrulhoAtual()) return null;
  return {
    itens: itens.filter(qtdDe).map((i) => ({ p: i.p, v: i.v, q: qtdDe(i) })),
    modo: modoAtual(), quantos: quantosNoModo(modoAtual()), recado: escolha.recado.trim(), preco: config.preco,
  };
}

// Linhas para a mensagem do WhatsApp.
export function linhasDoEmbrulho() {
  const atual = embrulhoAtual();
  if (!atual) return [];
  const linhas = [`🎁 ${atual.texto} — ${formatarPreco(atual.total)}`];
  itens.filter(qtdDe).forEach((i) => linhas.push(`• ${qtdDe(i)}x ${i.nome}`));
  if (unidades() > 1) linhas.push(`Como: ${MODOS[modoAtual()].toLowerCase()}`);
  if (escolha.recado.trim()) linhas.push(`Recado: ${escolha.recado.trim()}`);
  return linhas;
}

// ---------- Tela ----------

function htmlItem(i) {
  const q = qtdDe(i);
  const nome = esc(i.nome);
  return `<div class="emb-item">
    <label class="emb-marcar"><input type="checkbox" data-emb="${i.chave}" data-foco="marcar" ${q ? "checked" : ""}><span>${nome}</span></label>
    ${i.max > 1 && q ? `<div class="sc-qtd" data-emb-qtd="${i.chave}">
      <button type="button" data-passo="-1" data-foco="menos" aria-label="Embrulhar menos: ${nome}" ${q <= 1 ? "disabled" : ""}>−</button>
      <span class="emb-de" aria-live="polite">${q} de ${i.max}</span>
      <button type="button" data-passo="1" data-foco="mais" aria-label="Embrulhar mais: ${nome}" ${q >= i.max ? "disabled" : ""}>+</button>
    </div>` : ""}
  </div>`;
}

function desenhar() {
  $("embrulho").hidden = !config || !itens.length;
  if (!config || !itens.length) return;
  $("embrulho-quer").checked = escolha.quer;
  $("embrulho-preco").textContent = config.preco > 0 ? `${formatarPreco(config.preco)} por embrulho` : "Grátis";
  $("embrulho-escolhas").hidden = !escolha.quer;
  if (!escolha.quer) return;

  // a lista é refeita: devolve o foco para o mesmo controle
  const lista = $("embrulho-itens");
  const ativo = lista.contains(document.activeElement) ? document.activeElement : null;
  const chave = ativo && (ativo.dataset.emb ?? ativo.parentElement.dataset.embQtd);
  lista.innerHTML = itens.map(htmlItem).join("");
  if (ativo) {
    const linha = lista.querySelector(`[data-emb="${chave}"]`).closest(".emb-item");
    (linha.querySelector(`[data-foco="${ativo.dataset.foco}"]:not(:disabled)`) ?? linha.querySelector("input")).focus();
  }

  const varios = unidades() > 1;
  const modo = modoAtual();
  $("embrulho-modos").hidden = !varios;
  document.querySelectorAll("input[name='embrulho-modo']").forEach((r) => {
    r.checked = r.value === modo;
    const n = quantosNoModo(r.value);
    r.closest("label").querySelector("small").textContent = r.value === "jeito" ? "Você diz como dividir"
      : config.preco > 0 ? `${plural(n)} · ${formatarPreco(config.preco * n)}` : plural(n);
  });
  const quantos = quantosNoModo(modo);
  $("embrulho-quantos").hidden = modo !== "jeito";
  $("embrulho-quantos-valor").textContent = quantos;
  $("embrulho-menos").disabled = quantos <= minimo();
  $("embrulho-mais").disabled = quantos >= unidades();
  const aviso = varios && modo !== "cada" && minimo() > 1;
  $("embrulho-limite").textContent = aviso ? `Cabem até ${config.max_itens} itens em cada embrulho, por isso são no mínimo ${minimo()}.` : "";
  $("embrulho-recado-titulo").textContent = modo === "jeito" ? "Conte como dividir" : "Quer deixar um recado para a loja?";
  $("embrulho-recado").placeholder = modo === "jeito" ? "Ex.: o pijama com o body splash, e o gloss separado." : "Opcional. Ex.: é para a minha mãe.";

  const atual = embrulhoAtual();
  $("embrulho-soma").innerHTML = atual
    ? `<span>${plural(atual.quantos)}</span><span>${atual.total > 0 ? formatarPreco(atual.total) : "Grátis"}</span>`
    : "<span>Marque o que vai embrulhado</span>";
}

function mudou() {
  guardar();
  desenhar();
  aoMudar();
}

// A sacola mudou: atualiza a lista (quem saiu da sacola sai do embrulho).
export function atualizarEmbrulho(daSacola) {
  itens = daSacola.map(({ item, produto, variacao, qtd }) => {
    const opcao = textoDaOpcao(variacao);
    return { chave: `${item.p}:${item.v ?? ""}`, p: item.p, v: item.v, nome: opcao ? `${produto.nome} (${opcao})` : produto.nome, max: qtd };
  });
  desenhar();
}

// Lê de novo o preço (as donas podem ter mudado com a página aberta).
export async function recarregarEmbrulho() {
  try {
    const c = await lerEmbrulho();
    config = c.ativo ? c : null;
  } catch (erro) {
    console.error(erro);   // sem o ajuste, a loja só não oferece o embrulho
    config = null;
  }
  desenhar();
}

export async function configurarEmbrulho(callback) {
  aoMudar = callback;
  lerGuardada();
  $("embrulho-recado").value = escolha.recado;

  $("embrulho-quer").addEventListener("change", (e) => {
    escolha.quer = e.target.checked;
    // primeira vez: começa com tudo marcado
    if (escolha.quer && !unidades()) itens.forEach((i) => { escolha.qtds[i.chave] = i.max; });
    mudou();
  });
  $("embrulho-itens").addEventListener("change", (e) => {
    const i = itens.find((x) => x.chave === e.target.dataset.emb);
    if (!i) return;
    escolha.qtds[i.chave] = e.target.checked ? i.max : 0;
    mudou();
  });
  $("embrulho-itens").addEventListener("click", (e) => {
    const botao = e.target.closest("[data-passo]");
    if (!botao) return;
    const i = itens.find((x) => x.chave === botao.parentElement.dataset.embQtd);
    escolha.qtds[i.chave] = Math.max(1, Math.min(i.max, qtdDe(i) + Number(botao.dataset.passo)));
    mudou();
  });
  $("embrulho-modos").addEventListener("change", (e) => {
    if (e.target.name !== "embrulho-modo") return;
    escolha.modo = e.target.value;
    mudou();
  });
  $("embrulho-menos").addEventListener("click", () => { escolha.quantos = quantosNoModo("jeito") - 1; mudou(); });
  $("embrulho-mais").addEventListener("click", () => { escolha.quantos = quantosNoModo("jeito") + 1; mudou(); });
  $("embrulho-recado").addEventListener("input", (e) => { escolha.recado = e.target.value; guardar(); });

  await recarregarEmbrulho();
}
