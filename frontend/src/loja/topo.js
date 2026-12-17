// Cabeçalho da loja: transparente sobre o destaque de cetim, claro depois de rolar; menu ☰.

import { CONFIG } from "../config.js";

const topo = document.getElementById("topo");
const botaoMenu = document.getElementById("botao-menu");
const menu = document.getElementById("menu-loja");

// Enquanto o destaque ocupa a área do cabeçalho, ele fica transparente (texto branco).
function acompanharDestaque() {
  const destaque = document.getElementById("inicio");
  if (!destaque || !("IntersectionObserver" in window)) {
    topo.classList.remove("sobre-destaque");
    return;
  }
  // o fim do destaque é um degradê claro (~170 px): o cabeçalho fica claro antes de chegar nele
  const alturaTopo = topo.offsetHeight + 170;
  new IntersectionObserver(([entrada]) => {
    topo.classList.toggle("sobre-destaque", entrada.isIntersecting);
  }, { rootMargin: `-${alturaTopo}px 0px 0px 0px` }).observe(destaque);
}

function abrirMenu(abrir) {
  menu.hidden = !abrir;
  botaoMenu.setAttribute("aria-expanded", String(abrir));
  botaoMenu.setAttribute("aria-label", abrir ? "Fechar menu" : "Abrir menu");
}

function preencherLinksDoMenu() {
  const usuario = String(CONFIG.instagram || "").replace(/^@/, "");
  if (usuario) {
    const link = document.getElementById("menu-instagram");
    link.href = `https://instagram.com/${encodeURIComponent(usuario)}`;
    link.hidden = false;
  }
  if (CONFIG.whatsapp) {
    const link = document.getElementById("menu-whatsapp");
    link.href = `https://wa.me/${String(CONFIG.whatsapp).replace(/\D/g, "")}`;
    link.hidden = false;
  }
}

export function configurarTopo() {
  acompanharDestaque();
  preencherLinksDoMenu();

  botaoMenu.addEventListener("click", (e) => {
    e.stopPropagation();
    abrirMenu(menu.hidden);
  });
  menu.addEventListener("click", (e) => { if (e.target.closest("a")) abrirMenu(false); });
  document.addEventListener("click", (e) => { if (!menu.hidden && !menu.contains(e.target)) abrirMenu(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !menu.hidden) { abrirMenu(false); botaoMenu.focus(); } });
}
