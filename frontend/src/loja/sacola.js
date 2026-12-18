// Sacola: guardada no navegador da cliente.
// Formato: [{ p: produto_id, v: variacao_id | null, q: quantidade }]

import { CONFIG } from "../config.js";
import { esc, formatarPreco } from "../comum/formato.js";
import { rotuloVariacao, precoDe } from "../comum/produto.js";
import { toast } from "../comum/toast.js";
import { ICONE_WHATSAPP, ICONE_INSTAGRAM } from "../comum/icones.js";
import { estado } from "./estado.js";
import { fotoDe, htmlFoto } from "./regras.js";
import { htmlOpcaoPresente, montarMensagem, enviarWhatsApp, enviarInstagram } from "./pedido.js";
import { abrirPagamento, configurarPagamento } from "./pagamento.js";

const CHAVE_SACOLA = "zelie-sacola";
const janelaSacola = document.getElementById("janela-sacola");
let sacola = lerSacola();

// O localStorage pode ter sido editado à mão: só aceita ids e quantidades inteiros.
const idValido = (x) => Number.isInteger(x) && x > 0;

function lerSacola() {
  try {
    const dados = JSON.parse(localStorage.getItem(CHAVE_SACOLA) || "[]");
    if (!Array.isArray(dados)) return [];
    return dados
      .filter((i) => i && idValido(i.p) && (i.v === null || idValido(i.v)) && idValido(i.q))
      .map((i) => ({ p: i.p, v: i.v, q: Math.min(i.q, 99) }));
  } catch {
    return [];
  }
}

function salvarSacola() {
  try { localStorage.setItem(CHAVE_SACOLA, JSON.stringify(sacola)); } catch { /* modo anônimo */ }
  atualizarContadorSacola();
}

// Liga cada item da sacola ao produto atual do catálogo (preço e estoque atualizados).
function itensDaSacola() {
  return sacola.map((item) => {
    const produto = estado.produtos.find((p) => p.id === item.p);
    // guardado sem opção, mas o produto tem uma variação só (estoque): usa ela
    if (produto && item.v === null && (produto.variacoes || []).length === 1) item.v = produto.variacoes[0].id;
    const variacao = produto && item.v ? produto.variacoes.find((v) => v.id === item.v) : null;
    return { item, produto, variacao, qtd: item.q };
  }).filter((x) => x.produto && (x.item.v === null || x.variacao));
}

// Tira da sacola o que esgotou ou saiu do catálogo e ajusta quantidades ao estoque.
export function conciliarSacola() {
  const antes = JSON.stringify(sacola);
  sacola = itensDaSacola()
    .map(({ item, variacao }) => ({ ...item, q: variacao ? Math.min(item.q, variacao.estoque) : item.q }))
    .filter((item) => item.q > 0);
  if (JSON.stringify(sacola) !== antes) salvarSacola();
}

export function adicionarNaSacola(produto, variacao, qtd) {
  const vId = variacao ? variacao.id : null;
  const existente = sacola.find((i) => i.p === produto.id && i.v === vId);
  const limite = variacao ? variacao.estoque : 99;
  const atual = existente ? existente.q : 0;
  const nova = Math.min(atual + qtd, limite);
  if (existente) existente.q = nova;
  else sacola.push({ p: produto.id, v: vId, q: nova });
  salvarSacola();
  if (nova < atual + qtd) toast(`Adicionado! (limite de ${limite} pelo estoque)`);
  else toast("Adicionado à sacola 💕");
  animarBotaoSacola();
}

export function atualizarContadorSacola() {
  const total = sacola.reduce((s, i) => s + i.q, 0);
  const el = document.getElementById("contador-sacola");
  el.textContent = total;
  el.hidden = total === 0;
  document.getElementById("botao-sacola").setAttribute("aria-label", `Sacola (${total} ${total === 1 ? "item" : "itens"})`);
}

function animarBotaoSacola() {
  const b = document.getElementById("botao-sacola");
  b.classList.remove("pulsar");
  void b.offsetWidth;
  b.classList.add("pulsar");
}

function renderizarSacola() {
  const corpo = document.getElementById("sacola-itens");
  const rodape = document.getElementById("sacola-rodape");
  const itens = itensDaSacola();

  if (!itens.length) {
    corpo.innerHTML = `
      <div class="sacola-vazia">
        <p class="script">Sua sacola está vazia</p>
        <p>Escolha seus favoritos no catálogo e eles aparecem aqui.</p>
        <button type="button" class="botao botao-contorno" data-fechar>Ver o catálogo</button>
      </div>`;
    rodape.hidden = true;
    return;
  }

  corpo.innerHTML = itens.map(({ produto, variacao, qtd, item }) => {
    const preco = precoDe(produto, variacao);
    return `
      <div class="sacola-item" data-item="${item.p}:${item.v ?? ""}">
        <div class="miniatura-tabela">${htmlFoto(fotoDe(produto, variacao), produto.nome)}</div>
        <div class="sacola-item-info">
          <strong>${esc(produto.nome)}</strong>
          ${variacao && rotuloVariacao(variacao) ? `<span class="item-meta">${esc(rotuloVariacao(variacao))}</span>` : ""}
          <span class="item-meta">${formatarPreco(preco)} cada</span>
          <div class="sacola-item-acoes">
            <div class="seletor-qtd seletor-qtd-pequeno">
              <button type="button" data-menos aria-label="Diminuir">−</button>
              <span>${qtd}</span>
              <button type="button" data-mais aria-label="Aumentar">+</button>
            </div>
            <button type="button" class="link-remover" data-remover>Remover</button>
          </div>
        </div>
        <div class="sacola-item-total">${formatarPreco(preco * qtd)}</div>
      </div>`;
  }).join("");

  const total = itens.reduce((s, x) => s + precoDe(x.produto, x.variacao) * x.qtd, 0);
  document.getElementById("sacola-total").textContent = formatarPreco(total);
  document.getElementById("sacola-presente").innerHTML = htmlOpcaoPresente("presente-sacola");
  document.getElementById("sacola-envio").innerHTML =
    `<button type="button" class="botao botao-principal" data-pagar>Pagar pelo site (Pix ou cartão)</button>
     <p class="sacola-ou"><span>ou combine pela conversa</span></p>` +
    (CONFIG.whatsapp ? `<button type="button" class="botao botao-whatsapp" data-enviar="whatsapp">${ICONE_WHATSAPP} Enviar pedido pelo WhatsApp</button>` : "") +
    (CONFIG.instagram ? `<button type="button" class="botao botao-instagram" data-enviar="instagram">${ICONE_INSTAGRAM} Enviar pedido pelo Instagram</button>` : "");
  rodape.hidden = false;
}

function abrirSacola() {
  conciliarSacola();
  renderizarSacola();
  janelaSacola.showModal();
}

export function configurarSacola() {
  document.getElementById("botao-sacola").addEventListener("click", abrirSacola);
  configurarPagamento({ itens: itensDaSacola, voltar: abrirSacola });

  janelaSacola.addEventListener("click", (e) => {
    if (e.target === janelaSacola || e.target.closest("[data-fechar]")) { janelaSacola.close(); return; }

    const linha = e.target.closest("[data-item]");
    if (linha) {
      const [p, v] = linha.dataset.item.split(":").map((x) => (x === "" ? null : Number(x)));
      const item = sacola.find((i) => i.p === p && i.v === v);
      const dados = itensDaSacola().find((x) => x.item === item);
      if (item && e.target.closest("[data-mais]")) {
        const limite = dados?.variacao ? dados.variacao.estoque : 99;
        if (item.q < limite) item.q++;
        else toast("Não temos mais unidades desta opção.");
      }
      if (item && e.target.closest("[data-menos]")) item.q = Math.max(1, item.q - 1);
      if (item && e.target.closest("[data-remover]")) sacola = sacola.filter((i) => i !== item);
      salvarSacola();
      renderizarSacola();
      return;
    }

    const itens = itensDaSacola();
    if (!itens.length) return;
    if (e.target.closest("[data-pagar]")) { janelaSacola.close(); abrirPagamento(); return; }
    if (e.target.closest("[data-enviar='whatsapp']")) enviarWhatsApp(montarMensagem(itens));
    if (e.target.closest("[data-enviar='instagram']")) enviarInstagram(montarMensagem(itens));
  });
}
