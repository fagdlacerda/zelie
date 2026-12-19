// Home (index.html), no visual novo: sem vitrine de produtos, só a coleção da
// época em blocos divididos (imagem de um lado, alguns produtos do outro, alternando).
// O que aparece (textos, fotos, abas e produtos) as donas escolhem no painel,
// aba "Página inicial" (tabelas pagina_inicial_*).

import { siteConfigurado } from "../api/cliente.js";
import { listarCategorias, listarProdutosDaLoja } from "../api/catalogo.js";
import { carregarPaginaInicial } from "../api/pagina-inicial.js";
import { esc } from "../comum/formato.js";
import { temEstoque, fotoDe } from "../loja/regras.js";
import { atualizarContador, configurarMenu, montarMenuERodape } from "../novo/cabecalho.js";
import { cartaoProduto } from "../novo/cartao.js";
import { configurarGaveta, produtosDaGaveta } from "../novo/gaveta.js";

// quantos produtos cada bloco mostra (o desenho foi feito para isso)
const QUANTOS = { 1: 4, 2: 3, 3: 3 };

let categorias = [];
let todos = [];          // produtos que a loja mostra (preço e estoque), mais novos primeiro
let abas = [];           // abas do bloco 1

const $ = (id) => document.getElementById(id);
const texto = (id, valor) => { $(id).textContent = valor || ""; };
const linkCategoria = (id) => (id && categorias.some((c) => c.id === id) ? `catalogo.html?categoria=${id}` : "catalogo.html");

// Os produtos escolhidos, na ordem, que ainda estão disponíveis. Se algum
// esgotou ou foi escondido, completa com os mais novos da categoria (com foto).
function produtosParaMostrar(ids, categoriaId, quantos) {
  const porId = new Map(todos.map((p) => [p.id, p]));
  const lista = ids.map((id) => porId.get(id)).filter(Boolean).slice(0, quantos);
  if (lista.length < quantos && categoriaId) {
    const extras = todos.filter((p) => p.categoria_id === categoriaId && fotoDe(p) && !lista.includes(p));
    lista.push(...extras.slice(0, quantos - lista.length));
  }
  return lista;
}

// posições escolhidas no painel ("50% 30%"), uma para o computador e outra para
// o celular; o site corta as bordas em volta delas (o CSS escolhe qual usar)
const POSICAO_VALIDA = /^(100|[0-9]{1,2})% (100|[0-9]{1,2})%$/;

// f: qualquer coisa com foto_url, foto_posicao e foto_posicao_celular (bloco ou aba)
function criarFoto(f) {
  const img = new Image();
  img.alt = "";
  if (POSICAO_VALIDA.test(f.foto_posicao || "")) img.style.setProperty("--pos-pc", f.foto_posicao);
  if (POSICAO_VALIDA.test(f.foto_posicao_celular || "")) img.style.setProperty("--pos-cel", f.foto_posicao_celular);
  return img;
}

function foto(id, f) {
  const el = $(id);
  el.querySelectorAll("img").forEach((i) => i.remove());
  el.classList.toggle("sem-foto", !f?.foto_url);
  if (!f?.foto_url) return;
  const img = criarFoto(f);
  img.loading = id === "foto-1" ? "eager" : "lazy";
  img.src = f.foto_url;
  el.prepend(img);
}

// ---------- Bloco 1: foto + queridinhos em abas ----------
// Trocar de aba: os produtos somem e voltam suavemente; a foto nova aparece por
// cima da antiga. Nada troca antes de a imagem estar pronta, para não piscar.

const SAIDA = 220;            // ms; igual à transição de .grade-inicio no CSS
const ESPERA_MAXIMA = 900;    // internet lenta: mostra os produtos mesmo sem as fotos prontas

const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));
const semMovimento = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

let bloco1 = null;
let abaAberta = -1;
let vez = 0;                  // cliques rápidos: só a última troca vale

const fotoDaAba = (aba) => (aba.foto_url ? aba : bloco1);
const chaveDaFoto = (f) => [f.foto_url, f.foto_posicao, f.foto_posicao_celular].join("|");

async function trocarFotoBloco1(f, minhaVez) {
  const el = $("foto-1");
  const chave = chaveDaFoto(f);
  if (el.dataset.chave === chave) return;
  if (!f.foto_url) {
    el.dataset.chave = chave;
    el.classList.add("sem-foto");
    el.querySelectorAll("img").forEach((i) => { i.classList.add("saindo"); setTimeout(() => i.remove(), 700); });
    return;
  }
  const img = criarFoto(f);
  img.src = f.foto_url;
  try { await img.decode(); } catch { return; }   // não carregou: fica a foto atual
  if (minhaVez !== vez) return;
  el.dataset.chave = chave;
  const antigas = [...el.querySelectorAll("img")];
  img.classList.add("entrando");
  el.insertBefore(img, el.querySelector(".bloco-foto-texto"));
  img.getBoundingClientRect();                    // o navegador registra o começo da transição
  img.classList.remove("entrando");
  setTimeout(() => { antigas.forEach((i) => i.remove()); el.classList.remove("sem-foto"); }, semMovimento() ? 0 : 700);
}

async function trocarProdutos(aba, minhaVez) {
  const grade = $("queridinhos");
  const novos = document.createElement("div");
  novos.innerHTML = aba.mostrar.map((p) => cartaoProduto(p)).join("");
  const imagens = [...novos.querySelectorAll("img")];
  imagens.forEach((i) => { i.loading = "eager"; });
  grade.classList.add("trocando");
  const prontas = Promise.allSettled(imagens.map((i) => i.decode()));
  await Promise.all([espera(semMovimento() ? 0 : SAIDA), Promise.race([prontas, espera(ESPERA_MAXIMA)])]);
  if (minhaVez !== vez) return;
  // guarda a altura da aba mais alta: o que vem embaixo não pula a cada troca
  const altura = Math.max(grade.offsetHeight, parseFloat(grade.style.minHeight) || 0);
  grade.replaceChildren(...novos.children);
  grade.style.minHeight = `${altura}px`;
  grade.scrollLeft = 0;
  grade.getBoundingClientRect();
  grade.classList.remove("trocando");
}

function escolherAba(i, focar = false) {
  const aba = abas[i];
  document.querySelectorAll("#abas-queridinhos [role=tab]").forEach((b, j) => {
    b.setAttribute("aria-selected", String(i === j));
    b.tabIndex = i === j ? 0 : -1;
    if (i === j && focar) b.focus();
  });
  if (i === abaAberta) return;
  const primeira = abaAberta < 0;
  abaAberta = i;
  const link = $("link-queridinhos");
  link.href = linkCategoria(aba.categoria_id);
  link.textContent = `Descubra a seleção de ${aba.nome.toLowerCase()}`;
  if (primeira) {
    $("queridinhos").innerHTML = aba.mostrar.map((p) => cartaoProduto(p)).join("");
    foto("foto-1", fotoDaAba(aba));
    $("foto-1").dataset.chave = chaveDaFoto(fotoDaAba(aba));
    return;
  }
  vez += 1;
  trocarProdutos(aba, vez);
  trocarFotoBloco1(fotoDaAba(aba), vez);
}

// Ao passar o mouse ou tocar numa aba, já começa a baixar o que ela vai mostrar.
const adiantadas = new Set();
function adiantarAba(i) {
  if (!abas[i] || adiantadas.has(i)) return;
  adiantadas.add(i);
  [fotoDaAba(abas[i]).foto_url, ...abas[i].mostrar.map(fotoDe)].filter(Boolean).forEach((url) => { new Image().src = url; });
}

function montarBloco1(b) {
  texto("b1-sobre", b.sobre);
  texto("b1-titulo", b.titulo || "Zeliê");
  texto("b1-link", b.botao_texto || "Descubra");
  $("b1-link").href = linkCategoria(b.botao_categoria_id);
  bloco1 = b;

  abas = b.abas
    .map((a) => ({ ...a, mostrar: produtosParaMostrar(a.produtos, a.categoria_id, QUANTOS[1]) }))
    .filter((a) => a.mostrar.length);
  const temAbas = abas.length > 0;
  $("abas-queridinhos").hidden = !temAbas;
  $("link-queridinhos").hidden = !temAbas;
  $("b1-produtos-titulo").hidden = !temAbas;
  if (!temAbas) { $("queridinhos").innerHTML = ""; foto("foto-1", b); return; }
  $("abas-queridinhos").innerHTML = abas.map((a, i) =>
    `<button type="button" role="tab" id="aba-${i}" aria-controls="queridinhos" data-aba="${i}">${esc(a.nome)}</button>`).join("");
  escolherAba(0);
}

// ---------- Blocos 2 e 3: textos + produtos em grade ----------

function montarBlocoSimples(b) {
  const n = b.id;
  texto(`b${n}-sobre`, b.sobre);
  texto(`b${n}-titulo`, b.titulo);
  texto(`b${n}-frase`, b.frase);
  texto(`b${n}-link`, b.botao_texto || "Ver tudo");
  $(`b${n}-link`).href = linkCategoria(b.botao_categoria_id);
  foto(`foto-${n}`, b);
  const mostrar = produtosParaMostrar(b.produtos, b.botao_categoria_id, QUANTOS[n]);
  $(`b${n}-produtos`).innerHTML = mostrar.map((p) => cartaoProduto(p)).join("");
  // bloco sem nenhum produto disponível não aparece
  $(`bloco-${n}`).hidden = !mostrar.length;
}

// ---------- Eventos ----------

document.addEventListener("click", (e) => {
  const aba = e.target.closest("#abas-queridinhos [data-aba]");
  if (aba) escolherAba(Number(aba.dataset.aba));
});

["pointerover", "pointerdown", "focusin"].forEach((evento) => $("abas-queridinhos").addEventListener(evento, (e) => {
  const aba = e.target.closest("[data-aba]");
  if (aba) adiantarAba(Number(aba.dataset.aba));
}));

window.addEventListener("resize", () => { $("queridinhos").style.minHeight = ""; });

// setas do teclado nas abas (padrão de abas acessíveis)
$("abas-queridinhos").addEventListener("keydown", (e) => {
  if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
  const atual = Number(document.activeElement?.dataset.aba ?? 0);
  escolherAba((atual + (e.key === "ArrowRight" ? 1 : -1) + abas.length) % abas.length, true);
  e.preventDefault();
});

// ---------- Links antigos ----------
// Antes a vitrine era a página inicial: /#produto-12, /#catalogo, /#sacola e
// /?categoria=3 ainda podem estar em conversas e posts. Leva cada um ao lugar certo.

function redirecionarLinkAntigo() {
  const produto = location.hash.match(/^#produto-(\d+)$/);
  if (produto) { location.replace(`produto.html?id=${produto[1]}`); return true; }
  if (location.search.includes("categoria=") || ["#catalogo", "#sacola", "#contato"].includes(location.hash)) {
    location.replace(`catalogo.html${location.search}${location.hash}`);
    return true;
  }
  return false;
}

// ---------- Início ----------

function semConteudo() {
  // sem banco: fica só o título e o caminho para o catálogo
  texto("b1-titulo", "Zeliê");
  ["abas-queridinhos", "link-queridinhos", "b1-produtos-titulo", "bloco-2", "bloco-3"].forEach((id) => { $(id).hidden = true; });
  foto("foto-1", null);
}

async function iniciar() {
  if (redirecionarLinkAntigo()) return;
  atualizarContador();
  configurarMenu();
  configurarGaveta();
  if (!siteConfigurado) { semConteudo(); return; }
  let blocos;
  try {
    [categorias, todos, blocos] = await Promise.all([listarCategorias(), listarProdutosDaLoja(), carregarPaginaInicial()]);
  } catch (erro) {
    console.error(erro);
    semConteudo();
    return;
  }
  // mesma regra da vitrine: só aparece o que tem preço e estoque; mais novos primeiro
  todos = todos.filter((p) => Number(p.preco) > 0 && temEstoque(p)).sort((a, b) => b.id - a.id);
  montarMenuERodape(categorias, todos);
  produtosDaGaveta(todos);
  for (const b of blocos) {
    if (b.id === 1) montarBloco1(b); else montarBlocoSimples(b);
  }
  document.body.classList.add("carregada");
}

iniciar();
