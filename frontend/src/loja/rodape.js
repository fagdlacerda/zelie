// Rodapé: contatos (Instagram e WhatsApp) e faixa "Postou? Marca a gente".

import { CONFIG } from "../config.js";
import { esc, formatarTelefone } from "../comum/formato.js";
import { ICONE_WHATSAPP, ICONE_INSTAGRAM } from "../comum/icones.js";

export function montarContatosRodape() {
  const el = document.getElementById("rodape-contatos");
  const partes = [];
  const usuario = String(CONFIG.instagram || "").replace(/^@/, "");
  if (usuario) {
    partes.push(`<a class="contato" href="https://instagram.com/${encodeURIComponent(usuario)}" target="_blank" rel="noopener">
      <span class="contato-icone">${ICONE_INSTAGRAM}</span>@${esc(usuario)}</a>`);
  }
  if (CONFIG.whatsapp) {
    const numero = String(CONFIG.whatsapp).replace(/\D/g, "");
    partes.push(`<a class="contato" href="https://wa.me/${numero}" target="_blank" rel="noopener">
      <span class="contato-icone">${ICONE_WHATSAPP}</span>${esc(formatarTelefone(numero))}</a>`);
  }
  if (partes.length) partes.push('<p class="tagline">Dúvidas e pedidos</p>');
  el.innerHTML = partes.join("");

  if (usuario) {
    document.getElementById("rodape-faixa-texto").textContent =
      `Postou? Marca a @${usuario} que a gente reposta.`;
    document.getElementById("rodape-faixa").hidden = false;
  }
}
