// Página do pedido (pedido.html): a cliente volta da InfinitePay para cá.
// Endereço: /pedido.html?c=<código>&transaction_nsu=...&slug=...&receipt_url=...
// Mostra se o pagamento foi confirmado; o status vem do banco (status_pedido).

import { CONFIG } from "../config.js";
import { esc, formatarPreco } from "../comum/formato.js";
import { htmlFoto } from "../loja/regras.js";
import { confirmarPagamento, statusPedido } from "../api/pagamento.js";
import "../novo/brilhos.js";
import { concluirPedido, lerResumo, ultimoPedido } from "./resumo.js";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const caixa = document.getElementById("pedido");
const lateral = document.getElementById("pedido-resumo");
const parametros = new URLSearchParams(location.search);
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
const curto = (codigo) => codigo.slice(0, 8).toUpperCase();

function linkWhatsApp(texto) {
  const numero = String(CONFIG.whatsapp).replace(/\D/g, "");
  return numero ? `https://wa.me/${numero}?text=${encodeURIComponent(texto)}` : "";
}

function mostrar({ titulo, textos = [], passos = [], whatsapp, recarregar = false }) {
  const link = linkWhatsApp(whatsapp);
  caixa.innerHTML = `
    <div class="pd-cabeca">
      <h1>${esc(titulo)}</h1>
      ${textos.map((t) => `<p>${esc(t)}</p>`).join("")}
    </div>
    ${passos.length ? `<ol class="pd-passos">${passos.map(([t, d]) => `<li><div><strong>${esc(t)}</strong><span>${esc(d)}</span></div></li>`).join("")}</ol>` : ""}
    <div class="pd-botoes">
      ${recarregar ? `<button type="button" class="sc-botao" id="recarregar">Conferir de novo</button>` : `<a class="sc-botao" href="catalogo.html">Continuar comprando</a>`}
      ${link ? `<a class="pp-botao-contorno" href="${esc(link)}" target="_blank" rel="noopener">Falar com a loja no WhatsApp</a>` : ""}
    </div>`;
  document.getElementById("recarregar")?.addEventListener("click", () => location.reload());
}

function mostrarResumo(codigo, pedido, pago) {
  const resumo = lerResumo(codigo);
  const local = pedido.entrega === "local";
  lateral.innerHTML = `
    <h2>Seu pedido</h2>
    <p class="cp-suave">Código ${esc(curto(codigo))}</p>
    ${(resumo?.itens ?? []).map((i) => `
      <div class="pd-item">
        <span class="sc-foto">${htmlFoto(i.foto, i.nome)}</span>
        <span class="pd-item-nome"><span>${esc(i.nome)}</span><small>${esc([i.opcao, `${i.qtd} un.`].filter(Boolean).join(" · "))}</small></span>
        <span>${formatarPreco(i.total)}</span>
      </div>`).join("")}
    <div class="cp-resumo">
      ${resumo?.cupom ? `<div><span>Cupom ${esc(resumo.cupom.codigo)}</span><span>− ${formatarPreco(resumo.cupom.desconto)}</span></div>` : ""}
      ${resumo?.embrulho ? `<div><span>${esc(resumo.embrulho.texto)}</span><span>${resumo.embrulho.total > 0 ? formatarPreco(resumo.embrulho.total) : "grátis"}</span></div>` : ""}
      ${local ? `<div><span>Entrega</span><span>a combinar no WhatsApp</span></div>`
        : resumo?.frete != null ? `<div><span>Frete</span><span>${formatarPreco(resumo.frete)}</span></div>` : ""}
      <div class="cp-total"><span>${pago ? "Total pago" : "Total"}</span><strong>${formatarPreco(pedido.total)}</strong></div>
    </div>`;
  lateral.hidden = false;
}

async function iniciar() {
  const codigo = parametros.get("c") || parametros.get("order_nsu") || ultimoPedido() || "";
  if (!UUID.test(codigo)) {
    mostrar({ titulo: "Pedido não encontrado", textos: ["Se você acabou de pagar, fale com a gente pelo WhatsApp que a gente confere."], whatsapp: "Olá! Fiz um pedido pelo site e queria confirmar." });
    return;
  }
  const whatsapp = `Olá! Fiz o pedido ${curto(codigo)} pelo site da Zeliê.`;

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
    mostrar({ titulo: "Não conseguimos ver seu pedido agora", textos: ["Tente de novo daqui a pouco. Se já pagou, fique tranquila: fale com a gente pelo WhatsApp."], whatsapp, recarregar: true });
    return;
  }

  const local = pedido.entrega === "local";
  const pago = ["pago", "enviado", "entregue", "pago_sem_estoque"].includes(pedido.status);
  if (pago) concluirPedido(codigo);
  mostrarResumo(codigo, pedido, pago);
  document.title = `${pago ? "Pagamento confirmado" : "Seu pedido"} — Zeliê`;

  switch (pedido.status) {
    case "pago":
      mostrar({
        titulo: "Obrigada!",
        textos: ["Seu pagamento foi confirmado e já recebemos o seu pedido."],
        passos: [
          ["Pagamento confirmado", "Não precisa mandar o comprovante."],
          ["Vamos separar seu pedido", "Embalamos tudo com carinho."],
          local
            ? ["Combinamos a entrega", "Vamos te chamar no WhatsApp para acertar o valor e o horário."]
            : ["Envio pelos Correios", "Mandamos o código de rastreio no seu WhatsApp."],
        ],
        whatsapp,
      });
      break;
    case "enviado":
      mostrar({ titulo: "Seu pedido está a caminho", textos: [local ? "Ele já saiu para a entrega." : "Ele já foi enviado pelos Correios. O código de rastreio vai pelo seu WhatsApp."], whatsapp });
      break;
    case "entregue":
      mostrar({ titulo: "Pedido entregue", textos: ["Esperamos que você ame cada detalhe. Obrigada por comprar com a gente!"], whatsapp });
      break;
    case "pago_sem_estoque":
      mostrar({ titulo: "Pagamento recebido", textos: ["Seu pagamento entrou, mas um dos produtos acabou bem nessa hora.", "Vamos te chamar no WhatsApp para trocar ou devolver o valor, como você preferir."], whatsapp });
      break;
    case "aguardando_pagamento":
      mostrar({ titulo: "Ainda não recebemos a confirmação", textos: ["Se você já pagou, a confirmação pode levar alguns minutos.", "Se não chegou a pagar, seus produtos continuam na sacola: é só voltar e tentar de novo."], whatsapp, recarregar: true });
      break;
    default:
      mostrar({ titulo: "Pedido cancelado", textos: ["Este pedido não está mais valendo. Você pode voltar à loja e fazer um novo."], whatsapp });
  }
}

iniciar();
