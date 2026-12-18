// Topo (menu ☰ com as categorias, contador da sacola) e rodapé da loja no visual
// novo: usados pela home (index.html) e pela página do produto (produto.html).

import { CONFIG } from "../config.js";
import { esc } from "../comum/formato.js";
import { lerSacola, totalDeItens } from "../loja/sacola-guardada.js";

export function atualizarContador() {
  const total = totalDeItens(lerSacola());
  document.getElementById("contador-sacola").textContent = total ? String(total) : "";
  document.getElementById("botao-sacola").setAttribute("aria-label", `Sacola (${total} ${total === 1 ? "item" : "itens"})`);
}

const linkWhatsApp = () => CONFIG.whatsapp ? `https://wa.me/${String(CONFIG.whatsapp).replace(/\D/g, "")}` : "";
const linkInstagram = () => CONFIG.instagram ? `https://instagram.com/${encodeURIComponent(String(CONFIG.instagram).replace(/^@/, ""))}` : "";

export function montarMenuERodape(categorias, todos) {
  const menu = document.getElementById("pp-menu");
  const usadas = categorias.filter((c) => todos.some((p) => p.categoria_id === c.id));
  menu.innerHTML = `
    <a href="./">Início</a>
    <a href="catalogo.html#catalogo">Catálogo completo</a>
    ${usadas.map((c) => `<a href="catalogo.html?categoria=${c.id}#catalogo">${esc(c.nome)}</a>`).join("")}
    ${linkWhatsApp() ? `<a href="${esc(linkWhatsApp())}" target="_blank" rel="noopener">WhatsApp</a>` : ""}
    ${linkInstagram() ? `<a href="${esc(linkInstagram())}" target="_blank" rel="noopener">Instagram</a>` : ""}`;

  document.getElementById("rodape-atendimento").outerHTML = [
    linkWhatsApp() ? `<a href="${esc(linkWhatsApp())}" target="_blank" rel="noopener">WhatsApp</a>` : "",
    linkInstagram() ? `<a href="${esc(linkInstagram())}" target="_blank" rel="noopener">Instagram</a>` : "",
  ].join("");
  document.getElementById("rodape-siga").innerHTML = linkInstagram()
    ? `Siga: <a href="${esc(linkInstagram())}" target="_blank" rel="noopener">Instagram</a>` : "";
  document.getElementById("ano").textContent = new Date().getFullYear();
}

export function configurarMenu() {
  const botao = document.getElementById("botao-menu");
  const menu = document.getElementById("pp-menu");
  const abrir = (sim) => { menu.hidden = !sim; botao.setAttribute("aria-expanded", String(sim)); };
  botao.addEventListener("click", (e) => { e.stopPropagation(); abrir(menu.hidden); });
  document.addEventListener("click", (e) => { if (!menu.hidden && !e.target.closest("#pp-menu")) abrir(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !menu.hidden) { abrir(false); botao.focus(); } });
}


// a sacola pode mudar em outra aba do navegador
window.addEventListener("storage", atualizarContador);
window.addEventListener("pageshow", atualizarContador);
