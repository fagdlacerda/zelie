// Página do pedido (pedido.html): a cliente volta da InfinitePay para cá.
// Endereço: /pedido.html?c=<código>&transaction_nsu=...&slug=...&receipt_url=...
// Mostra se o pagamento foi confirmado; o status vem do banco (status_pedido).

import { CONFIG } from "../config.js";
import { esc, formatarPreco } from "../comum/formato.js";
import { ICONE_WHATSAPP } from "../comum/icones.js";
import { confirmarPagamento, statusPedido } from "../api/pagamento.js";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const caixa = document.getElementById("pedido");
const parametros = new URLSearchParams(location.search);
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

function lerUltimoPedido() {
  try { return localStorage.getItem("zelie-ultimo-pedido"); } catch { return null; }
}

function linkWhatsApp(texto) {
  const numero = String(CONFIG.whatsapp).replace(/\D/g, "");
  return numero ? `https://wa.me/${numero}?text=${encodeURIComponent(texto)}` : "";
}

function mostrar({ titulo, script, textos, codigo, whatsapp }) {
  const link = whatsapp ? linkWhatsApp(whatsapp) : "";
  caixa.innerHTML = `
    ${script ? `<p class="script">${esc(script)}</p>` : ""}
    <h1>${esc(titulo)}</h1>
    ${textos.map((t) => `<p>${t}</p>`).join("")}
    ${codigo ? `<p class="codigo-pedido">Código do pedido: ${esc(codigo.slice(0, 8).toUpperCase())}</p>` : ""}
    <div class="acoes">
      ${link ? `<a class="botao botao-whatsapp" href="${esc(link)}" target="_blank" rel="noopener">${ICONE_WHATSAPP} Falar com a loja</a>` : ""}
      <a class="botao botao-contorno" href="/">Voltar à loja</a>
    </div>`;
}

function esvaziarSacola() {
  try {
    localStorage.removeItem("zelie-sacola");
    localStorage.removeItem("zelie-ultimo-pedido");
  } catch { /* sem storage */ }
}

async function iniciar() {
  const codigo = parametros.get("c") || parametros.get("order_nsu") || lerUltimoPedido() || "";
  if (!UUID.test(codigo)) {
    mostrar({ titulo: "Pedido não encontrado", textos: ["Se você acabou de pagar, fale com a gente pelo WhatsApp que a gente confere."], whatsapp: "Olá! Fiz um pedido pelo site e queria confirmar." });
    return;
  }
  const curto = codigo.slice(0, 8).toUpperCase();
  const msgWhats = `Olá! Fiz o pedido ${curto} pelo site da Zeliê.`;

  // Voltou da InfinitePay: pede ao servidor para conferir (reserva do aviso automático).
  const transacao = parametros.get("transaction_nsu");
  const slug = parametros.get("slug");
  if (transacao && slug) {
    try {
      await confirmarPagamento({ order_nsu: codigo, transaction_nsu: transacao, slug, receipt_url: parametros.get("receipt_url") });
    } catch { /* o status abaixo diz o que aconteceu */ }
  }

  // A confirmação pode levar alguns segundos: tenta por ~30 s.
  let pedido = null;
  for (let tentativa = 0; tentativa < 10; tentativa++) {
    try { pedido = await statusPedido(codigo); } catch { pedido = null; }
    if (!pedido || pedido.status !== "aguardando_pagamento") break;
    await esperar(3000);
  }

  if (!pedido) {
    mostrar({ titulo: "Não conseguimos ver seu pedido agora", textos: ["Tente recarregar a página daqui a pouco. Se já pagou, fique tranquila: fale com a gente pelo WhatsApp."], codigo, whatsapp: msgWhats });
    return;
  }

  const local = pedido.entrega === "local";
  switch (pedido.status) {
    case "pago":
    case "enviado":
    case "entregue":
      esvaziarSacola();
      mostrar({
        script: "Obrigada!",
        titulo: "Pagamento confirmado",
        textos: [
          `Recebemos seu pagamento de <strong>${esc(formatarPreco(pedido.total))}</strong>. 💕`,
          local
            ? "Vamos te chamar no WhatsApp para combinar o valor e o horário da entrega."
            : "Vamos separar e enviar pelos Correios. Mandamos o código de rastreio no seu WhatsApp.",
        ],
        codigo, whatsapp: msgWhats,
      });
      break;
    case "pago_sem_estoque":
      esvaziarSacola();
      mostrar({
        titulo: "Pagamento recebido",
        textos: ["Seu pagamento entrou, mas um dos produtos acabou bem nessa hora. 😔", "Vamos te chamar no WhatsApp para trocar ou devolver o valor, como você preferir."],
        codigo, whatsapp: msgWhats,
      });
      break;
    case "aguardando_pagamento":
      mostrar({
        titulo: "Ainda não recebemos a confirmação",
        textos: ["Se você pagou com Pix ou cartão, a confirmação pode levar alguns minutos. Recarregue esta página daqui a pouco.", "Se não chegou a pagar, é só voltar à loja e tentar de novo."],
        codigo, whatsapp: msgWhats,
      });
      break;
    default:
      mostrar({ titulo: "Pedido cancelado", textos: ["Este pedido não foi pago. Você pode voltar à loja e fazer um novo."], codigo, whatsapp: msgWhats });
  }
}

iniciar();
