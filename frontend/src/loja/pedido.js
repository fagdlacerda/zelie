// Pedido pelo WhatsApp: monta a mensagem e abre a conversa.

import { CONFIG } from "../config.js";
import { formatarPreco } from "../comum/formato.js";
import { rotuloVariacao, precoDe } from "../comum/produto.js";

// ---------- Mensagem ----------

// itens: [{ produto, variacao, qtd }]; extra/linhasExtras: valor e texto do embrulho e do cupom
export function montarMensagem(itens, extra = 0, linhasExtras = []) {
  const linhas = ["Olá! Vim pelo site da Zeliê e quero fazer este pedido:", ""];
  let total = 0;
  itens.forEach(({ produto, variacao, qtd }) => {
    const preco = precoDe(produto, variacao);
    const opcao = variacao ? rotuloVariacao(variacao) : "";
    total += preco * qtd;
    linhas.push(`• ${qtd}x ${produto.nome}${opcao ? ` (${opcao})` : ""} — ${formatarPreco(preco * qtd)}`);
  });
  if (linhasExtras.length) linhas.push("", ...linhasExtras);
  linhas.push("", `Total: ${formatarPreco(total + extra)}`);
  linhas.push("", "Pode confirmar a disponibilidade? 💕");
  return linhas.join("\n");
}

// ---------- Envio ----------

export function enviarWhatsApp(mensagem) {
  const numero = String(CONFIG.whatsapp).replace(/\D/g, "");
  window.open(`https://wa.me/${numero}?text=${encodeURIComponent(mensagem)}`, "_blank", "noopener");
}
