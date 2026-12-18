// Aba Pedidos: pedidos pagos pelo site. A dona vê quem comprou, o endereço e
// os itens, e marca enviado/entregue. O pagamento e a baixa no estoque já
// foram feitos pelo servidor (o pedido pago também aparece na aba Vendas).

import { STATUS_PEDIDO, contarPedidosParaEnviar, listarPedidos, mudarStatusPedido } from "../api/pedidos.js";
import { esc, formatarPreco, formatarTelefone } from "../comum/formato.js";
import { toast } from "../comum/toast.js";
import { podeEditar } from "./estado.js";
import { confirmarComSegundoClique } from "./ui.js";

const FILTROS = {
  "para-enviar": ["pago", "pago_sem_estoque"],
  "aguardando": ["aguardando_pagamento"],
  "enviados": ["enviado"],
  "entregues": ["entregue"],
  "cancelados": ["cancelado", "expirado"],
  "todos": [],
};

// Próximo passo de cada status (botão do admin).
const ACOES = {
  aguardando_pagamento: [{ status: "cancelado", texto: "Cancelar", confirmar: "Cancelar mesmo?" }],
  pago: [{ status: "enviado", texto: "Marcar enviado" }],
  pago_sem_estoque: [{ status: "cancelado", texto: "Resolvido: cancelar", confirmar: "Já devolveu o dinheiro?" }],
  enviado: [{ status: "entregue", texto: "Marcar entregue" }],
};

const abaPedidos = document.getElementById("aba-pedidos");
let pedidos = [];

export function abaPedidosVisivel() {
  return !abaPedidos.hidden;
}

function dataHora(iso) {
  return new Date(iso).toLocaleString("pt-BR", {
    timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit",
  });
}

function linkWhatsApp(p) {
  const texto = `Olá, ${p.nome.split(" ")[0]}! Aqui é da Zeliê, sobre o seu pedido nº ${p.id} do site.`;
  return `https://wa.me/55${p.whatsapp}?text=${encodeURIComponent(texto)}`;
}

function pagamentoTexto(p) {
  if (!p.pago_em) return "";
  const metodo = p.metodo_pagamento === "pix" ? "Pix"
    : p.metodo_pagamento === "credit_card" ? `Cartão${p.parcelas > 1 ? ` ${p.parcelas}x` : ""}`
    : (p.metodo_pagamento || "");
  const recibo = p.recibo_url ? ` · <a href="${esc(p.recibo_url)}" target="_blank" rel="noopener">recibo</a>` : "";
  return `<div class="item-meta">Pago em ${esc(dataHora(p.pago_em))} · ${esc(metodo)}${recibo}</div>`;
}

function htmlPedido(p) {
  const itens = p.pedido_itens.map((i) =>
    `<div>${i.quantidade}× ${esc(i.descricao)} <span class="item-meta">(${formatarPreco(i.preco_unitario)})</span></div>`).join("");
  const entrega = p.entrega === "local"
    ? `<strong>Entrega local</strong> <span class="etiqueta etiqueta-atencao">frete a combinar</span>`
    : `<strong>${esc(p.frete_servico || "Correios")}</strong>${p.frete_prazo_dias ? ` <span class="item-meta">(${p.frete_prazo_dias} dias úteis)</span>` : ""}`;
  const acoes = podeEditar()
    ? (ACOES[p.status] || []).map((a) =>
        `<button type="button" class="botao botao-contorno botao-pequeno" data-pedido="${p.id}" data-status="${a.status}"
          ${a.confirmar ? `data-texto-confirmar="${esc(a.confirmar)}"` : ""}>${esc(a.texto)}</button>`).join("")
    : "";
  return `
    <article class="cartao-pedido-painel status-${esc(p.status)}">
      <header>
        <div>
          <strong class="numero-pedido">Pedido nº ${p.id}</strong>
          <strong>${esc(p.nome)}</strong>
          <span class="item-meta">· ${esc(dataHora(p.criado_em))} · código ${esc(p.codigo.slice(0, 8).toUpperCase())}</span>
        </div>
        <span class="etiqueta etiqueta-${esc(p.status)}">${esc(STATUS_PEDIDO[p.status] || p.status)}</span>
      </header>
      <div class="pedido-colunas">
        <div>
          <div class="item-meta">Cliente</div>
          <a href="${esc(linkWhatsApp(p))}" target="_blank" rel="noopener">${esc(formatarTelefone(p.whatsapp))}</a>
          ${p.aceita_novidades ? `<div class="item-meta">✓ aceita novidades</div>` : ""}
        </div>
        <div>
          <div class="item-meta">Entrega</div>
          ${entrega}
          <div>${esc(p.endereco)}</div>
          <div>${esc(p.cidade)}/${esc(p.uf)} · CEP ${esc(p.cep.replace(/^(\d{5})(\d{3})$/, "$1-$2"))}</div>
          ${p.presente ? `<div>🎁 <strong>embalagem para presente</strong></div>` : ""}
        </div>
        <div>
          <div class="item-meta">Itens</div>
          ${itens}
        </div>
        <div class="pedido-valores">
          <div class="item-meta">Valores</div>
          <div>Produtos ${formatarPreco(p.subtotal)}</div>
          ${p.entrega === "local" ? "" : `<div>Frete ${formatarPreco(p.frete)}</div>`}
          <div><strong>Total ${formatarPreco(p.total)}</strong></div>
          ${pagamentoTexto(p)}
        </div>
      </div>
      ${p.observacao_loja ? `<p class="pedido-observacao">${esc(p.observacao_loja)}</p>` : ""}
      ${acoes ? `<div class="pedido-acoes">${acoes}</div>` : ""}
    </article>`;
}

function renderizarPedidos() {
  const lista = document.getElementById("lista-pedidos");
  if (!pedidos.length) {
    lista.innerHTML = `<p class="vazio">Nenhum pedido aqui.</p>`;
    return;
  }
  lista.innerHTML = pedidos.map(htmlPedido).join("");
}

export async function atualizarContadorPedidos() {
  try {
    const n = await contarPedidosParaEnviar();
    document.getElementById("contador-pedidos").textContent = n ? ` (${n})` : "";
  } catch (erro) {
    console.error(erro);
  }
}

export async function carregarPedidos() {
  const filtro = document.getElementById("filtro-pedidos").value;
  try {
    pedidos = await listarPedidos(FILTROS[filtro] ?? []);
  } catch (erro) {
    console.error(erro);
    toast("Erro ao carregar os pedidos. Rode o supabase/06_pedidos.sql no Supabase.", "erro");
    return;
  }
  renderizarPedidos();
  atualizarContadorPedidos();
}

export function configurarPedidos() {
  document.getElementById("filtro-pedidos").addEventListener("change", carregarPedidos);
  document.getElementById("atualizar-pedidos").addEventListener("click", carregarPedidos);

  document.getElementById("lista-pedidos").addEventListener("click", async (e) => {
    const botao = e.target.closest("[data-pedido][data-status]");
    if (!botao || !podeEditar()) return;
    if (botao.dataset.textoConfirmar && !confirmarComSegundoClique(botao, botao.dataset.textoConfirmar)) return;
    botao.disabled = true;
    try {
      await mudarStatusPedido(Number(botao.dataset.pedido), botao.dataset.status);
      toast(`Pedido nº ${botao.dataset.pedido}: ${STATUS_PEDIDO[botao.dataset.status]}.`);
      await carregarPedidos();
    } catch (erro) {
      console.error(erro);
      toast(`Não foi possível atualizar: ${erro.message}`, "erro");
      botao.disabled = false;
    }
  });
}
