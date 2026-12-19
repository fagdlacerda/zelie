// Tela de categoria (catalogo.html): abas de categoria, filtro de tamanho, ordem e
// grade de produtos. O endereço diz o que está aberto (?categoria=7 ou ?busca=gloss),
// então dá para mandar o link, e o "voltar" do navegador funciona.

import { esc } from "../comum/formato.js";
import { compararTamanhos, ordemDaLoja } from "../comum/produto.js";
import { buscarProdutos, categoriasComTotal, linkDaCategoria } from "../novo/busca.js";
import { marcarCategoriaNoMenu } from "../novo/cabecalho.js";
import { cartaoProduto } from "../novo/cartao.js";
import { estado } from "./estado.js";
import { faixaDePreco, opcoesDoProduto } from "./regras.js";

const $ = (id) => document.getElementById(id);
const grade = $("grade");

// O 1º produto ocupa 4 espaços: 21 produtos = 6 linhas certinhas de 4 no computador.
const PRIMEIRA_LEVA = 21;
const PROXIMAS = 20;
const MINIMO_PARA_DESTAQUE = 5;   // com menos que isso, todos do mesmo tamanho

// Só tamanho de roupa vira filtro (P, M, G, 6, 8, 10...); "200ml" e "9cm" não.
const TAMANHO_DE_ROUPA = /^(PP|P|M|G|GG|XG|XGG|U|ÚNICO|\d{1,2})$/i;

function tamanhosDisponiveis(p) {
  const tamanhos = (p.variacoes || [])
    .filter((v) => v.estoque > 0 && v.tamanho && TAMANHO_DE_ROUPA.test(v.tamanho.trim()))
    .map((v) => v.tamanho);
  return [...new Set(tamanhos)].sort(compararTamanhos);
}

// linha pequena do cartão: "P · M", ou "5 opções" (cores, fragrâncias)
function detalheDoCartao(p) {
  const tamanhos = tamanhosDisponiveis(p);
  if (tamanhos.length) return tamanhos.join(" · ");
  const opcoes = opcoesDoProduto(p).filter((v) => v.estoque > 0).length;
  return opcoes > 1 ? `${opcoes} opções` : "";
}

function produtosAbertos() {
  if (estado.busca) return buscarProdutos(estado.produtos, estado.busca);
  if (estado.categoria === null) return estado.produtos;
  return estado.produtos.filter((p) => p.categoria_id === estado.categoria);
}

// Numa categoria vale a ordem escolhida pelas donas no painel ("Destaques");
// em "Ver tudo" e na busca, que misturam categorias, os mais novos primeiro.
const ordemAberta = () => estado.ordem ?? (estado.categoria === null ? "novos" : "destaque");

function ordenar(lista) {
  const ordem = ordemAberta();
  if (ordem === "novos") return lista;
  if (ordem === "destaque") return [...lista].sort(ordemDaLoja);
  const sinal = ordem === "menor" ? 1 : -1;
  return [...lista].sort((a, b) => sinal * (faixaDePreco(a).min - faixaDePreco(b).min));
}

// ---------- Desenho da tela ----------

export function mostrarAviso(html) {
  grade.className = "cat-grade";
  grade.innerHTML = `<p class="aviso">${html}</p>`;
  $("cat-filtros").hidden = true;
  $("mostrar-mais").hidden = true;
}

function desenharTitulo() {
  const categoria = estado.categorias.find((c) => c.id === estado.categoria);
  const titulo = estado.busca ? `Busca: “${estado.busca}”` : categoria ? categoria.nome : "Todos os produtos";
  $("titulo-categoria").textContent = titulo;
  $("caminho-atual").textContent = titulo;
  document.title = `${titulo} — Zeliê`;

  // "Ver tudo" fica marcado só sem busca
  const aberta = estado.busca ? undefined : estado.categoria;
  $("cat-abas").innerHTML = [{ id: null, nome: "Ver tudo" }, ...categoriasComTotal(estado.categorias, estado.produtos)]
    .map((c) => `<a href="${linkDaCategoria(c.id)}"${c.id === aberta ? ' aria-current="page"' : ""}>${esc(c.nome)}</a>`).join("");
  marcarCategoriaNoMenu(aberta);

  // no celular as abas deslizam: deixa a categoria aberta à vista
  const abas = $("cat-abas");
  const atual = abas.querySelector("[aria-current]");
  if (atual) abas.scrollLeft = atual.offsetLeft - (abas.clientWidth - atual.offsetWidth) / 2;
}

function desenharTamanhos(lista) {
  // "Ver tudo" mistura roupa adulta, infantil e maquiagem: o filtro só ajuda numa categoria
  const tamanhos = estado.categoria === null
    ? [] : [...new Set(lista.flatMap(tamanhosDisponiveis))].sort(compararTamanhos);
  if (!tamanhos.includes(estado.tamanho)) estado.tamanho = null;
  const el = $("cat-tamanhos");
  el.hidden = tamanhos.length < 2;
  el.innerHTML = `<span class="cat-rotulo">Tamanho</span>` + [null, ...tamanhos].map((t) =>
    `<button type="button" aria-pressed="${t === estado.tamanho}" data-tamanho="${esc(t ?? "")}">${esc(t ?? "Todos")}</button>`).join("");
}

function desenharGrade(lista) {
  const filtrada = ordenar(estado.tamanho ? lista.filter((p) => tamanhosDisponiveis(p).includes(estado.tamanho)) : lista);
  $("cat-filtros").hidden = lista.length === 0;
  $("cat-total").textContent = `${filtrada.length} ${filtrada.length === 1 ? "produto" : "produtos"}`;
  $("cat-ordem").options[0].hidden = $("cat-ordem").options[0].disabled = estado.categoria === null;
  $("cat-ordem").value = ordemAberta();
  $("mostrar-mais").hidden = filtrada.length <= estado.mostrar;

  if (!filtrada.length) {
    grade.className = "cat-grade";
    grade.innerHTML = estado.busca
      ? `<p class="vazio">Nenhum produto encontrado. Tente outra palavra ou <a href="catalogo.html">veja todos os produtos</a>.</p>`
      : `<p class="vazio">Novidades chegando em breve.</p>`;
    return;
  }
  const comDestaque = filtrada.length >= MINIMO_PARA_DESTAQUE;
  grade.className = `cat-grade${filtrada.length < 4 ? " cat-poucos" : ""}`;
  grade.innerHTML = filtrada.slice(0, estado.mostrar)
    .map((p, i) => cartaoProduto(p, { detalhe: detalheDoCartao(p), grande: comDestaque && i === 0 })).join("");
}

export function desenharCatalogo() {
  const lista = produtosAbertos();
  desenharTitulo();
  desenharTamanhos(lista);
  desenharGrade(lista);
}

// ---------- Endereço ----------

// Lê ?categoria= / ?busca= e o que estava filtrado ali (guardado no histórico do navegador).
export function abrirDoEndereco() {
  const parametros = new URLSearchParams(location.search);
  const id = Number(parametros.get("categoria"));
  const guardado = history.state || {};
  estado.busca = (parametros.get("busca") || "").trim().slice(0, 60);
  estado.categoria = !estado.busca && estado.categorias.some((c) => c.id === id) ? id : null;
  estado.tamanho = guardado.tamanho ?? null;
  estado.ordem = ["destaque", "novos", "menor", "maior"].includes(guardado.ordem) ? guardado.ordem : null;
  estado.mostrar = Math.max(PRIMEIRA_LEVA, Number(guardado.mostrar) || 0);
  desenharCatalogo();
}

// Guarda os filtros nesta entrada do histórico: voltando do produto, a lista está igual.
function guardarFiltros() {
  const { tamanho, ordem, mostrar } = estado;
  history.replaceState({ tamanho, ordem, mostrar }, "");
}

export function configurarCatalogo() {
  // links para o próprio catálogo (abas, menu, rodapé, busca) trocam a lista sem recarregar
  document.addEventListener("click", (e) => {
    const link = e.target.closest("a[href]");
    if (!link || e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    if (link.target || link.origin !== location.origin || link.pathname !== location.pathname || link.hash) return;
    if (!estado.produtos.length) return;   // ainda carregando (ou deu erro): navega normal
    e.preventDefault();
    if (link.search !== location.search) history.pushState(null, "", link.pathname + link.search);
    else history.replaceState(null, "");
    abrirDoEndereco();
    window.scrollTo({ top: 0, behavior: "instant" });
  });
  window.addEventListener("popstate", () => { if (estado.produtos.length) abrirDoEndereco(); });

  $("cat-tamanhos").addEventListener("click", (e) => {
    const botao = e.target.closest("[data-tamanho]");
    if (!botao) return;
    estado.tamanho = botao.dataset.tamanho || null;
    estado.mostrar = PRIMEIRA_LEVA;
    guardarFiltros();
    desenharCatalogo();
    $("cat-tamanhos").querySelector('[aria-pressed="true"]')?.focus();   // os botões foram refeitos
  });

  $("cat-ordem").addEventListener("change", (e) => {
    estado.ordem = e.target.value;
    guardarFiltros();
    desenharGrade(produtosAbertos());
  });

  $("mostrar-mais").addEventListener("click", () => {
    const antes = estado.mostrar;
    estado.mostrar += PROXIMAS;
    guardarFiltros();
    desenharGrade(produtosAbertos());
    grade.children[antes]?.focus({ preventScroll: true });   // teclado continua do 1º produto novo
  });
}
