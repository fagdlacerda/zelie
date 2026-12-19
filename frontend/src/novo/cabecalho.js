// Topo e rodapé da loja no visual novo, usados pela home (index.html), pela página
// do produto (produto.html) e pelo catálogo (catalogo.html): contador da sacola,
// menu lateral (☰ ou lupa) com busca e categorias, e os links do rodapé.

import { CONFIG } from "../config.js";
import { esc, formatarPreco } from "../comum/formato.js";
import { faixaDePreco, fotoDe } from "../loja/regras.js";
import { lerSacola, totalDeItens } from "../loja/sacola-guardada.js";
import "./brilhos.js";
import "./rolagem.js";
import { buscarProdutos, categoriasComTotal, linkDaBusca, linkDaCategoria } from "./busca.js";

export function atualizarContador() {
  const total = totalDeItens(lerSacola());
  // cada botão existe duas vezes: no cabeçalho e na barra branca do alto da página
  document.querySelectorAll("[data-contador-sacola]").forEach((el) => { el.textContent = total ? String(total) : ""; });
  document.querySelectorAll("[data-abrir-sacola]").forEach((el) =>
    el.setAttribute("aria-label", `Sacola (${total} ${total === 1 ? "item" : "itens"})`));
}

const linkWhatsApp = () => CONFIG.whatsapp ? `https://wa.me/${String(CONFIG.whatsapp).replace(/\D/g, "")}` : "";
const linkInstagram = () => CONFIG.instagram ? `https://instagram.com/${encodeURIComponent(String(CONFIG.instagram).replace(/^@/, ""))}` : "";

const htmlContatos = () => [
  linkWhatsApp() ? `<a href="${esc(linkWhatsApp())}" target="_blank" rel="noopener">WhatsApp</a>` : "",
  linkInstagram() ? `<a href="${esc(linkInstagram())}" target="_blank" rel="noopener">Instagram</a>` : "",
].join("");

// ---------- Menu lateral ----------

const MAX_RESULTADOS = 8;
let produtosDaLoja = [];

function criarMenu() {
  const menu = document.createElement("dialog");
  menu.id = "pp-menu";
  menu.className = "pp-menu";
  menu.setAttribute("aria-label", "Menu da loja");
  menu.innerHTML = `
    <div class="pp-menu-corpo">
      <button type="button" class="pp-icone pp-menu-fechar" aria-label="Fechar menu">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>
      </button>
      <form class="pp-menu-busca" role="search">
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>
        <input type="search" id="menu-busca" placeholder="O que você procura?" aria-label="Buscar produto" maxlength="60" autocomplete="off" enterkeyhint="search">
      </form>
      <div class="pp-menu-resultados" id="menu-resultados" aria-live="polite" hidden></div>
      <nav class="pp-menu-categorias" id="menu-categorias" aria-label="Categorias">
        <a href="catalogo.html"><span>Ver tudo</span></a>
      </nav>
      <div class="pp-menu-links"><a href="./">Início</a>${htmlContatos()}</div>
    </div>`;
  document.body.append(menu);
  return menu;
}

function mostrarResultados(texto) {
  const resultados = document.getElementById("menu-resultados");
  const buscando = texto.trim().length > 0;
  resultados.hidden = !buscando;
  document.getElementById("menu-categorias").hidden = buscando;
  if (!buscando) { resultados.innerHTML = ""; return; }

  const achados = buscarProdutos(produtosDaLoja, texto);
  if (!achados.length) {
    resultados.innerHTML = `<p class="pp-cinza">Nenhum produto encontrado para “${esc(texto.trim())}”.</p>`;
    return;
  }
  resultados.innerHTML = achados.slice(0, MAX_RESULTADOS).map((p) => {
    const foto = fotoDe(p);
    const { min, max } = faixaDePreco(p);
    return `<a class="pp-resultado" href="produto.html?id=${p.id}">
        <span class="pp-resultado-foto">${foto ? `<img src="${esc(foto)}" alt="" loading="lazy">` : ""}</span>
        <span><span>${esc(p.nome)}</span><span class="pp-resultado-preco">${min === max ? "" : "a partir de "}${formatarPreco(min)}</span></span>
      </a>`;
  }).join("") + (achados.length > MAX_RESULTADOS
    ? `<a class="pp-menu-todos" href="${esc(linkDaBusca(texto))}">Ver os ${achados.length} resultados</a>` : "");
}

export function configurarMenu() {
  const menu = criarMenu();
  const botoes = document.querySelectorAll("[data-abrir-menu]");
  const marcarAberto = (aberto) => botoes.forEach((b) => b.setAttribute("aria-expanded", String(aberto)));
  const campo = document.getElementById("menu-busca");

  const abrir = (focarBusca) => {
    menu.showModal();
    marcarAberto(true);
    if (focarBusca) campo.focus();
    else menu.querySelector(".pp-menu-fechar").focus();   // no celular, não abre o teclado sozinho
  };

  botoes.forEach((b) => b.addEventListener("click", () => abrir(false)));
  // a lupa e a barra de busca são links para o catálogo; com o menu pronto, abrem direto na busca
  document.querySelectorAll("[data-abrir-busca]").forEach((b) =>
    b.addEventListener("click", (e) => { e.preventDefault(); abrir(true); }));
  menu.addEventListener("close", () => {
    marcarAberto(false);
    campo.value = "";
    mostrarResultados("");
  });
  menu.addEventListener("click", (e) => {
    // fora do painel (fundo escuro), no × ou ao escolher um link
    if (e.target === menu || e.target.closest(".pp-menu-fechar") || e.target.closest("a")) menu.close();
  });
  campo.addEventListener("input", () => mostrarResultados(campo.value));
  campo.form.addEventListener("submit", (e) => {
    e.preventDefault();
    const texto = campo.value;
    if (!texto.trim()) return;
    // um link de verdade: no catálogo, a própria página troca a lista sem recarregar
    const link = document.createElement("a");
    link.href = linkDaBusca(texto);
    menu.append(link);
    link.click();
    link.remove();
  });
}

// Categoria aberta em destaque no menu (null = "Ver tudo"; undefined = nenhuma).
export function marcarCategoriaNoMenu(id) {
  document.querySelectorAll("#menu-categorias a").forEach((a) => {
    const marcada = id !== undefined && a.dataset.categoria === String(id ?? "");
    if (marcada) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
  });
}

export function montarMenuERodape(categorias, todos) {
  produtosDaLoja = todos;
  document.getElementById("menu-categorias").innerHTML =
    [{ id: null, nome: "Ver tudo", total: todos.length }, ...categoriasComTotal(categorias, todos)].map((c) =>
      `<a href="${linkDaCategoria(c.id)}" data-categoria="${c.id ?? ""}"><span>${esc(c.nome)}</span><small aria-label="${c.total} produtos">${c.total}</small></a>`).join("");
  // quem já estava digitando enquanto o catálogo carregava vê os resultados
  mostrarResultados(document.getElementById("menu-busca").value);

  montarRodape();
}

export function montarRodape() {
  document.getElementById("rodape-atendimento").innerHTML = htmlContatos();
  document.getElementById("rodape-siga").innerHTML = linkInstagram()
    ? `Siga: <a href="${esc(linkInstagram())}" target="_blank" rel="noopener">Instagram</a>` : "";
  document.getElementById("ano").textContent = new Date().getFullYear();
}

// a sacola pode mudar em outra aba do navegador
window.addEventListener("storage", atualizarContador);
window.addEventListener("pageshow", atualizarContador);
