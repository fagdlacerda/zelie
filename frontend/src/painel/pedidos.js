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
let filtroAtual = "para-enviar";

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

function metodoTexto(p) {
  if (!p.pago_em) return p.status === "aguardando_pagamento" ? "aguardando" : "";
  return p.metodo_pagamento === "pix" ? "Pix"
    : p.metodo_pagamento === "credit_card" ? `Cartão${p.parcelas > 1 ? ` ${p.parcelas}x` : ""}`
    : (p.metodo_pagamento || "");
}

// Selo da situação: bordô = precisa de ação; cinza = resolvido.
const SELO = {
  pago: ["Pago · enviar", "selo-acao"],
  pago_sem_estoque: ["Pago sem estoque", "selo-acao"],
  aguardando_pagamento: ["Aguardando pagamento", "selo-espera"],
  enviado: ["Enviado", "selo-neutro"],
  entregue: ["Entregue", "selo-neutro"],
  cancelado: ["Cancelado", "selo-apagado"],
  expirado: ["Expirado", "selo-apagado"],
};

const MODO_EMBRULHO = { junto: "tudo junto", cada: "um embrulho para cada", jeito: "do jeito da cliente (veja o recado)" };

function htmlPresente(p) {
  const e = p.embrulho;
  if (!e) return p.presente ? '<span class="ped-presente">🎁 Embalagem para presente</span>' : "";   // pedidos antigos
  return `<div class="ped-embrulho">
    <strong>Para presente: ${p.embrulhos} embrulho${p.embrulhos === 1 ? "" : "s"}</strong>
    ${(e.itens || []).map((i) => `<span>${Number(i.quantidade)}× ${esc(i.descricao)}</span>`).join("")}
    ${(e.itens || []).reduce((s, i) => s + Number(i.quantidade), 0) > 1 ? `<span class="ped-cinza">Como: ${esc(MODO_EMBRULHO[e.modo] || "")}</span>` : ""}
    ${e.recado ? `<p>Recado: “${esc(e.recado)}”</p>` : ""}
  </div>`;
}

function htmlPedido(p) {
  const [selo, classeSelo] = SELO[p.status] || [STATUS_PEDIDO[p.status] || p.status, "selo-neutro"];
  const itens = p.pedido_itens.map((i) =>
    `<div class="ped-linha"><span>${i.quantidade}× ${esc(i.descricao)}</span><span>${formatarPreco(i.quantidade * Number(i.preco_unitario))}</span></div>`).join("");
  const frete = p.entrega === "local"
    ? `<div class="ped-linha ped-cinza"><span>Frete · entrega local</span><span>a combinar</span></div>`
    : `<div class="ped-linha ped-cinza"><span>Frete · ${esc(p.frete_servico || "Correios")}${p.frete_prazo_dias ? ` (${p.frete_prazo_dias} dias úteis)` : ""}</span><span>${formatarPreco(p.frete)}</span></div>`;
  const embrulhos = p.embrulhos > 0
    ? `<div class="ped-linha"><span>${p.embrulhos} embrulho${p.embrulhos === 1 ? "" : "s"} para presente</span><span>${Number(p.embrulho_total) > 0 ? formatarPreco(p.embrulho_total) : "grátis"}</span></div>` : "";
  const metodo = metodoTexto(p);
  const acoes = podeEditar() ? (ACOES[p.status] || []) : [];
  const botoes = acoes.map((a, n) =>
    `<button type="button" class="botao ${n === 0 && a.status !== "cancelado" ? "botao-escuro" : "botao-contorno"}" data-pedido="${p.id}" data-status="${a.status}"
      ${a.confirmar ? `data-texto-confirmar="${esc(a.confirmar)}"` : ""}>${esc(a.texto)}</button>`).join("");
  return `
    <article class="pedido status-${esc(p.status)}">
      <div class="ped-col ped-cliente">
        <div class="ped-titulo"><strong>Pedido nº ${p.id}</strong><span class="selo-pedido ${classeSelo}">${esc(selo)}</span></div>
        <span class="ped-cinza">${esc(dataHora(p.criado_em))} · código ${esc(p.codigo.slice(0, 8).toUpperCase())}</span>
        <span class="ped-nome">${esc(p.nome)}</span>
        <a href="${esc(linkWhatsApp(p))}" target="_blank" rel="noopener">${esc(formatarTelefone(p.whatsapp))} · conversar no WhatsApp</a>
        ${p.aceita_novidades ? '<span class="ped-cinza">✓ aceita receber novidades</span>' : ""}
      </div>
      <div class="ped-col ped-itens">
        ${itens}
        ${Number(p.desconto) > 0 ? `<div class="ped-linha"><span>Cupom ${esc(p.cupom)}</span><span>− ${formatarPreco(p.desconto)}</span></div>` : ""}
        ${embrulhos}
        ${frete}
        <div class="ped-linha ped-total"><span>Total${metodo ? ` · ${esc(metodo)}` : ""}</span><span>${formatarPreco(p.total)}</span></div>
        <span class="ped-cinza ped-endereco">${esc(p.endereco)} · ${esc(p.cidade)}/${esc(p.uf)} · CEP ${esc(p.cep.replace(/^(\d{5})(\d{3})$/, "$1-$2"))}</span>
        ${htmlPresente(p)}
        ${p.observacao_loja ? `<p class="pedido-observacao">${esc(p.observacao_loja)}</p>` : ""}
      </div>
      <div class="ped-col ped-acoes">
        ${botoes || `<span class="ped-cinza ped-sem-acao">${p.status === "entregue" ? "Pedido concluído" : p.status === "cancelado" || p.status === "expirado" ? "Nada a fazer" : ""}</span>`}
        ${p.pago_em ? `<span class="ped-cinza">Pago em ${esc(dataHora(p.pago_em))}</span>` : ""}
        ${p.recibo_url ? `<a class="ped-recibo" href="${esc(p.recibo_url)}" target="_blank" rel="noopener">Ver recibo</a>` : ""}
      </div>
    </article>`;
}

function renderizarPedidos() {
  const lista = document.getElementById("lista-pedidos");
  if (!pedidos.length) {
    lista.innerHTML = `<p class="vazio">${filtroAtual === "para-enviar" ? "Nenhum pedido pago esperando envio." : "Nenhum pedido aqui."}</p>`;
    return;
  }
  lista.innerHTML = pedidos.map(htmlPedido).join("");
}

export async function atualizarContadorPedidos() {
  try {
    const n = await contarPedidosParaEnviar();
    const contador = document.getElementById("contador-pedidos");
    contador.textContent = n ? String(n) : "";
    contador.title = n ? `${n} pedido${n === 1 ? "" : "s"} pago${n === 1 ? "" : "s"} esperando envio` : "";
  } catch (erro) {
    console.error(erro);
  }
}

export async function carregarPedidos() {
  try {
    pedidos = await listarPedidos(FILTROS[filtroAtual] ?? []);
  } catch (erro) {
    console.error(erro);
    toast("Erro ao carregar os pedidos. Rode o supabase/16_embrulho_e_cupons.sql no Supabase.", "erro");
    return;
  }
  renderizarPedidos();
  atualizarContadorPedidos();
}

export function configurarPedidos() {
  document.getElementById("filtro-pedidos").addEventListener("click", (e) => {
    const b = e.target.closest("[data-filtro]");
    if (!b) return;
    filtroAtual = b.dataset.filtro;
    document.querySelectorAll("#filtro-pedidos [data-filtro]").forEach((x) => {
      x.classList.toggle("ativo", x === b);
      x.setAttribute("aria-selected", String(x === b));
    });
    carregarPedidos();
  });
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
