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

function foto(id, caminho, posicao, posicaoCelular) {
  const el = $(id);
  el.querySelector("img")?.remove();
  el.classList.toggle("sem-foto", !caminho);
  if (!caminho) return;
  el.insertAdjacentHTML("afterbegin", `<img src="${esc(caminho)}" alt="" loading="${id === "foto-1" ? "eager" : "lazy"}">`);
  const img = el.querySelector("img");
  if (POSICAO_VALIDA.test(posicao || "")) img.style.setProperty("--pos-pc", posicao);
  if (POSICAO_VALIDA.test(posicaoCelular || "")) img.style.setProperty("--pos-cel", posicaoCelular);
}

// ---------- Bloco 1: foto + queridinhos em abas ----------

function escolherAba(i, focar = false) {
  const aba = abas[i];
  document.querySelectorAll("#abas-queridinhos [role=tab]").forEach((b, j) => {
    b.setAttribute("aria-selected", String(i === j));
    b.tabIndex = i === j ? 0 : -1;
    if (i === j && focar) b.focus();
  });
  $("queridinhos").innerHTML = aba.mostrar.map((p) => cartaoProduto(p)).join("");
  const link = $("link-queridinhos");
  link.href = linkCategoria(aba.categoria_id);
  link.textContent = `Descubra a seleção de ${aba.nome.toLowerCase()}`;
}

function montarBloco1(b) {
  texto("b1-sobre", b.sobre);
  texto("b1-titulo", b.titulo || "Zeliê");
  texto("b1-link", b.botao_texto || "Descubra");
  $("b1-link").href = linkCategoria(b.botao_categoria_id);
  foto("foto-1", b.foto_url, b.foto_posicao, b.foto_posicao_celular);

  abas = b.abas
    .map((a) => ({ ...a, mostrar: produtosParaMostrar(a.produtos, a.categoria_id, QUANTOS[1]) }))
    .filter((a) => a.mostrar.length);
  const temAbas = abas.length > 0;
  $("abas-queridinhos").hidden = !temAbas;
  $("link-queridinhos").hidden = !temAbas;
  $("b1-produtos-titulo").hidden = !temAbas;
  if (!temAbas) { $("queridinhos").innerHTML = ""; return; }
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
  foto(`foto-${n}`, b.foto_url, b.foto_posicao, b.foto_posicao_celular);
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
  for (const b of blocos) {
    if (b.id === 1) montarBloco1(b); else montarBlocoSimples(b);
  }
  document.body.classList.add("carregada");
}

iniciar();
