// Política de privacidade: liga o link do WhatsApp ao número da loja (.env).
import { CONFIG } from "../config.js";
import "../novo/brilhos.js";

const numero = String(CONFIG.whatsapp).replace(/\D/g, "");
const link = document.getElementById("link-whatsapp-privacidade");
if (numero) {
  link.href = `https://wa.me/${numero}`;
  link.target = "_blank";
  link.rel = "noopener";
} else {
  link.replaceWith(document.createTextNode("WhatsApp da loja"));
}
