// Aba "Página inicial" do painel (desenho 13 em docs/design): as donas escolhem
// o que aparece na home da loja. À esquerda os 3 blocos; à direita o bloco
// escolhido: foto, textos, para onde o botão leva e os produtos, um por um.
// O bloco 1 tem abas ("Queridinhos"), cada uma com a sua categoria e produtos.
//
// As alterações ficam num rascunho até clicar em Salvar (salva os blocos que
// mudaram, cada um de uma vez no banco: tudo ou nada).

import { carregarPaginaInicial, salvarBlocoInicial } from "../api/pagina-inicial.js";
import { enviarFoto } from "../api/fotos.js";
import { esc, formatarPreco } from "../comum/formato.js";
import { toast } from "../comum/toast.js";
import { fotoDe } from "../loja/regras.js";
import { dados, podeEditar } from "./estado.js";

// quantos produtos cada bloco mostra na home
const QUANTOS = { 1: 4, 2: 3, 3: 3 };
const LADO = {
  1: "Foto à esquerda · produtos à direita, em abas (\"Queridinhos da Zeliê\")",
  2: "Produtos à esquerda · foto à direita",
  3: "Foto à esquerda · produtos à direita",
};
const FOTO_ESQUERDA = { 1: true, 2: false, 3: true };

const listaBlocos = document.getElementById("pi-blocos");
const editor = document.getElementById("pi-editor");
const arquivo = document.getElementById("pi-arquivo");

let salvos = [];        // como está no banco
let rascunho = [];      // o que está sendo editado
let escolhido = 1;      // id do bloco aberto
let abaAtual = 0;       // aba aberta no bloco 1
let busca = "";
let filtroCat;           // categoria do catálogo embaixo: undefined = a da aba/bloco, 0 = todas
let carregado = false;

const copia = (x) => JSON.parse(JSON.stringify(x));
const bloco = () => rascunho.find((b) => b.id === escolhido);
const mudou = (b) => JSON.stringify(b) !== JSON.stringify(salvos.find((s) => s.id === b.id));
const algoMudou = () => rascunho.some(mudou);
const normalizar = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

// a lista de produtos que está sendo editada agora (da aba aberta, ou do bloco)
function listaAtual() {
  const b = bloco();
  if (!b.com_abas) return b.produtos;
  return b.abas[abaAtual]?.produtos ?? null;
}

// de quem é a foto: do bloco ou da aba aberta (os dois têm os mesmos campos de foto)
const donoDaFoto = (alvo) => (alvo === "aba" ? bloco().abas[abaAtual] : bloco());
const alvoDe = (el) => el.closest("[data-alvo]")?.dataset.alvo || "bloco";

const produto = (id) => dados.produtos.find((p) => p.id === id);
const estoqueTotal = (p) => (p.variacoes || []).reduce((s, v) => s + (v.estoque || 0), 0);

// ---------- Carregar ----------

export async function carregarPaginaInicialDoPainel() {
  if (carregado && algoMudou()) { renderizar(); return; }   // não perde o rascunho
  try {
    salvos = await carregarPaginaInicial();
  } catch (erro) {
    console.error(erro);
    editor.innerHTML = '<p class="vazio">Não foi possível carregar a página inicial. Rode o supabase/08_pagina_inicial.sql no Supabase.</p>';
    return;
  }
  rascunho = copia(salvos);
  carregado = true;
  if (!rascunho.some((b) => b.id === escolhido)) escolhido = rascunho[0]?.id ?? 1;
  renderizar();
}

// ---------- Desenhar ----------

function renderizar() {
  renderizarBlocos();
  renderizarEditor();
}

function resumoBloco(b) {
  if (b.com_abas) {
    const n = b.abas.reduce((s, a) => s + a.produtos.length, 0);
    return `${b.abas.length} ${b.abas.length === 1 ? "aba" : "abas"} · ${n} produtos`;
  }
  return `${b.produtos.length} ${b.produtos.length === 1 ? "produto" : "produtos"}`;
}

function renderizarBlocos() {
  listaBlocos.innerHTML = rascunho.map((b) => {
    const marcado = b.id === escolhido;
    return `<button type="button" class="pi-bloco ${marcado ? "ativo" : ""}" role="option" aria-selected="${marcado}" data-bloco="${b.id}">
      <span class="pi-mini ${FOTO_ESQUERDA[b.id] ? "" : "direita"}" aria-hidden="true"><span></span><span></span></span>
      <span class="pi-bloco-texto">
        <span class="pi-bloco-nome">${b.id} · ${esc(b.titulo || "Sem título")}${mudou(b) ? ' <span class="pi-alterado">não salvo</span>' : ""}</span>
        <span class="pi-bloco-resumo">${resumoBloco(b)}</span>
      </span>
    </button>`;
  }).join("");
}

function opcoesCategoria(selecionada) {
  return `<option value="">Catálogo inteiro</option>` + dados.categorias.map((c) =>
    `<option value="${c.id}" ${c.id === selecionada ? "selected" : ""}>${esc(c.nome)}</option>`).join("");
}

// Molduras com o mesmo formato do recorte do site (largura / altura da área da foto):
// computador = 37% de 1440px por 860px; celular = 390px por 560px (bloco 1) ou 480px.
const MOLDURA_PC = 533 / 860;
const MOLDURA_CEL = { 1: 390 / 560, 2: 390 / 480, 3: 390 / 480 };
const POSICAO_VALIDA = /^(100|[0-9]{1,2})% (100|[0-9]{1,2})%$/;

// cada moldura tem a sua posição: "pc" -> foto_posicao, "cel" -> foto_posicao_celular
const CAMPO_POSICAO = { pc: "foto_posicao", cel: "foto_posicao_celular" };

function posicaoDe(b, tipo) {
  const valor = b[CAMPO_POSICAO[tipo]];
  const [x, y] = (POSICAO_VALIDA.test(valor || "") ? valor : "50% 50%").split(" ").map((v) => parseInt(v, 10));
  return { x, y };
}

// alvo "aba": a foto só daquela aba (bloco 1); sem ela, a loja usa a do bloco
function htmlFoto(b, editavel, alvo = "bloco") {
  const daAba = alvo === "aba";
  const rotulo = daAba ? `Foto da aba "${esc(b.nome)}"` : b.com_abas ? "Foto padrão do bloco" : "Foto";
  const tamanho = daAba ? "" : `<p class="pi-tamanho"><strong>Tamanho da foto:</strong> em pé, 1200 × 1600 px ou maior (proporção 3:4).
    O site corta as bordas, mais dos lados no computador e mais em cima e embaixo no celular.
    Deixe o principal no meio da foto, com uma folga em volta.${b.com_abas ? " Esta foto aparece nas abas que não têm foto própria." : ""}</p>`;
  if (!b.foto_url) {
    return `<div class="pi-foto-coluna" data-alvo="${alvo}">
      <span class="pi-rotulo">${rotulo}</span>
      ${daAba ? '<p class="pi-sem-foto-propria">Sem foto própria: nesta aba aparece a foto padrão do bloco.</p>'
        : '<div class="pi-foto sem-foto"><span>Sem foto: aparece um fundo bordô</span></div>'}
      ${editavel ? `<div class="pi-foto-acoes"><button type="button" class="botao botao-contorno" data-acao="trocar-foto">${daAba ? "Pôr foto nesta aba" : "Pôr foto"}</button></div>` : ""}
      ${tamanho}
    </div>`;
  }
  const moldura = (tipo, proporcao, nome) => `<figure class="pi-moldura-item">
      <div class="pi-moldura ${editavel ? "arrastavel" : ""}" data-moldura="${tipo}" style="aspect-ratio: ${proporcao.toFixed(4)}"
        ${editavel ? `tabindex="0" role="slider" aria-label="Posição da foto no ${nome.toLowerCase()} (use as setas)"` : ""}>
        <img src="${esc(b.foto_url)}" alt="" draggable="false">
      </div>
      <figcaption>${nome}</figcaption>
    </figure>`;
  return `<div class="pi-foto-coluna" data-alvo="${alvo}">
    <span class="pi-rotulo">${rotulo}${editavel ? " · arraste cada uma para escolher o que aparece" : ""}</span>
    <div class="pi-molduras">
      ${moldura("pc", MOLDURA_PC, "Computador")}
      ${moldura("cel", MOLDURA_CEL[daAba ? 1 : b.id] || MOLDURA_CEL[2], "Celular")}
    </div>
    ${editavel ? `<div class="pi-foto-acoes">
      <button type="button" class="botao botao-contorno" data-acao="trocar-foto">Trocar foto</button>
      <button type="button" class="link-acao" data-acao="centralizar-foto">Centralizar</button>
      <button type="button" class="link-acao" data-acao="tirar-foto">Tirar</button>
    </div>` : ""}
    ${tamanho}
  </div>`;
}

// aplica a posição de cada moldura (o style vai por JS, já validado)
function mostrarPosicao() {
  if (!bloco()) return;
  editor.querySelectorAll(".pi-moldura").forEach((m) => {
    const { x, y } = posicaoDe(donoDaFoto(alvoDe(m)), m.dataset.moldura);
    m.querySelector("img").style.objectPosition = `${x}% ${y}%`;
    m.setAttribute("aria-valuetext", `${x}% na horizontal, ${y}% na vertical`);
  });
}

function definirPosicao(alvo, tipo, x, y) {
  const limitar = (v) => Math.round(Math.min(100, Math.max(0, v)));
  donoDaFoto(alvo)[CAMPO_POSICAO[tipo]] = `${limitar(x)}% ${limitar(y)}%`;
  mostrarPosicao();
}

// Arrastar: com object-fit: cover a foto fica maior que a moldura; arrastar
// para a direita mostra mais da esquerda (a posição diminui), na proporção
// de quanto a foto sobra para cada lado.
function configurarArrastar() {
  let arrasto = null;
  editor.addEventListener("pointerdown", (e) => {
    const moldura = e.target.closest(".pi-moldura.arrastavel");
    if (!moldura || !podeEditar()) return;
    const img = moldura.querySelector("img");
    if (!img.naturalWidth) return;
    const caixa = moldura.getBoundingClientRect();
    const escala = Math.max(caixa.width / img.naturalWidth, caixa.height / img.naturalHeight);
    arrasto = {
      moldura, alvo: alvoDe(moldura), tipo: moldura.dataset.moldura, inicioX: e.clientX, inicioY: e.clientY,
      ...posicaoDe(donoDaFoto(alvoDe(moldura)), moldura.dataset.moldura),
      sobraX: img.naturalWidth * escala - caixa.width, sobraY: img.naturalHeight * escala - caixa.height,
    };
    moldura.setPointerCapture(e.pointerId);
    moldura.classList.add("arrastando");
    e.preventDefault();
  });
  editor.addEventListener("pointermove", (e) => {
    if (!arrasto) return;
    const dx = e.clientX - arrasto.inicioX, dy = e.clientY - arrasto.inicioY;
    definirPosicao(arrasto.alvo, arrasto.tipo,
      arrasto.sobraX > 1 ? arrasto.x - (dx / arrasto.sobraX) * 100 : arrasto.x,
      arrasto.sobraY > 1 ? arrasto.y - (dy / arrasto.sobraY) * 100 : arrasto.y,
    );
  });
  const soltar = () => {
    if (!arrasto) return;
    arrasto.moldura.classList.remove("arrastando");
    arrasto = null;
    aposDigitar();
  };
  editor.addEventListener("pointerup", soltar);
  editor.addEventListener("pointercancel", soltar);
  // teclado: setas movem 5% (com Shift, 1%)
  editor.addEventListener("keydown", (e) => {
    if (!e.target.classList?.contains("pi-moldura") || !podeEditar()) return;
    const passo = e.shiftKey ? 1 : 5;
    const tipo = e.target.dataset.moldura;
    const alvo = alvoDe(e.target);
    const { x, y } = posicaoDe(donoDaFoto(alvo), tipo);
    const mov = { ArrowLeft: [passo, 0], ArrowRight: [-passo, 0], ArrowUp: [0, passo], ArrowDown: [0, -passo] }[e.key];
    if (!mov) return;
    e.preventDefault();
    definirPosicao(alvo, tipo, x + mov[0], y + mov[1]);
    aposDigitar();
  });
}

function htmlTextos(b, editavel) {
  const dis = editavel ? "" : "disabled";
  return `<div class="pi-textos">
    <div class="campo"><label for="pi-sobre">Texto pequeno (em cima do título)</label>
      <input id="pi-sobre" data-campo="sobre" maxlength="80" value="${esc(b.sobre)}" ${dis}></div>
    <div class="campo"><label for="pi-titulo">Título</label>
      <input id="pi-titulo" class="pi-titulo" data-campo="titulo" maxlength="120" value="${esc(b.titulo)}" ${dis}></div>
    ${b.id === 1 ? "" : `<div class="campo"><label for="pi-frase">Frase</label>
      <textarea id="pi-frase" data-campo="frase" maxlength="400" rows="3" ${dis}>${esc(b.frase)}</textarea></div>`}
    <div class="pi-duas">
      <div class="campo"><label for="pi-botao">Texto do ${b.id === 1 ? "link na foto" : "botão"}</label>
        <input id="pi-botao" data-campo="botao_texto" maxlength="60" value="${esc(b.botao_texto)}" ${dis}></div>
      <div class="campo"><label for="pi-destino">Leva para</label>
        <select id="pi-destino" data-campo="botao_categoria_id" ${dis}>${opcoesCategoria(b.botao_categoria_id)}</select></div>
    </div>
  </div>`;
}

function htmlAbas(b, editavel) {
  if (!b.com_abas) return "";
  const chips = b.abas.map((a, i) =>
    `<button type="button" class="chip ${i === abaAtual ? "ativo" : ""}" data-aba-inicio="${i}">${esc(a.nome)}</button>`).join("");
  const aba = b.abas[abaAtual];
  const dis = editavel ? "" : "disabled";
  const detalhe = aba ? `<div class="pi-aba-detalhe">
      <div class="campo"><label for="pi-aba-nome">Nome da aba</label>
        <input id="pi-aba-nome" data-aba-campo="nome" maxlength="40" value="${esc(aba.nome)}" ${dis}></div>
      <div class="campo"><label for="pi-aba-cat">"Descubra a seleção" leva para</label>
        <select id="pi-aba-cat" data-aba-campo="categoria_id" ${dis}>${opcoesCategoria(aba.categoria_id)}</select></div>
      ${editavel ? `<div class="pi-aba-acoes">
        <span class="pi-mover" role="group" aria-label="Ordem da aba">
          <button type="button" data-acao="aba-esquerda" aria-label="Mover a aba para a esquerda" ${abaAtual === 0 ? "disabled" : ""}>‹</button>
          <button type="button" data-acao="aba-direita" aria-label="Mover a aba para a direita" ${abaAtual === b.abas.length - 1 ? "disabled" : ""}>›</button>
        </span>
        <button type="button" class="link-acao pi-tirar-aba" data-acao="tirar-aba">Tirar esta aba</button>
      </div>` : ""}
    </div>
    ${htmlFoto(aba, editavel, "aba")}` : '<p class="campo-ajuda">Nenhuma aba. Crie a primeira.</p>';
  return `<div class="pi-abas">
    <div class="chips">${chips}${editavel && b.abas.length < 5 ? '<button type="button" class="chip pi-nova-aba" data-acao="nova-aba">+ Aba</button>' : ""}</div>
    ${detalhe}
  </div>`;
}

function htmlProdutos(b, editavel) {
  const lista = listaAtual();
  if (!lista) return "";
  const limite = QUANTOS[b.id];
  const cartoes = lista.map((id, i) => {
    const p = produto(id);
    if (!p) return "";
    const foto = fotoDe(p);
    const selo = !p.visivel ? "Escondido" : estoqueTotal(p) <= 0 ? "Esgotado" : !foto ? "Sem foto" : "";
    return `<div class="pi-produto ${i >= limite ? "reserva" : ""}">
      <div class="pi-produto-foto">
        ${foto ? `<img src="${esc(foto)}" alt="" loading="lazy">` : ""}
        <span class="pi-pos">${i + 1}</span>
        ${selo ? `<span class="pi-selo">${selo}</span>` : ""}
      </div>
      <span class="pi-produto-nome">${esc(p.nome)}</span>
      <div class="pi-produto-pe">
        <span class="pi-preco">${formatarPreco(Number(p.preco))}</span>
        ${editavel ? `<span class="pi-mover">
          <button type="button" data-mover="${i}" data-direcao="-1" aria-label="Mover ${esc(p.nome)} para antes" ${i === 0 ? "disabled" : ""}>‹</button>
          <button type="button" data-mover="${i}" data-direcao="1" aria-label="Mover ${esc(p.nome)} para depois" ${i === lista.length - 1 ? "disabled" : ""}>›</button>
          <button type="button" data-tirar="${i}" aria-label="Tirar ${esc(p.nome)} da página inicial">×</button>
        </span>` : ""}
      </div>
    </div>`;
  }).join("");

  const vazio = lista.length ? "" : '<p class="campo-ajuda">Nenhum produto escolhido: a loja mostra os mais novos da categoria.</p>';
  const adicionar = editavel ? `<div class="pi-busca">
      <div class="pi-busca-topo">
        <span class="pi-rotulo">Adicionar: clique no produto</span>
        <label class="pi-busca-campo">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>
          <input id="pi-busca" type="search" placeholder="Buscar pelo nome" value="${esc(busca)}" autocomplete="off" aria-label="Buscar produto pelo nome">
        </label>
      </div>
      <div class="chips pi-filtro" role="group" aria-label="Categoria">${htmlFiltroCategorias()}</div>
      <div id="pi-resultados" class="pi-catalogo">${htmlResultados()}</div>
    </div>` : "";

  return `<div class="pi-produtos">
    <div class="pi-produtos-topo">
      <span class="pi-rotulo">Produtos que aparecem${b.com_abas && b.abas[abaAtual] ? ` na aba "${esc(b.abas[abaAtual].nome)}"` : ""}</span>
      <span class="campo-ajuda">A home mostra os ${limite} primeiros. Se um esgotar ou for escondido, entra o próximo da lista, e depois os mais novos da categoria.</span>
    </div>
    ${vazio}
    <div class="pi-grade">${cartoes}</div>
    ${adicionar}
  </div>`;
}

// categoria que o catálogo de baixo mostra: a escolhida nas pílulas, ou a da aba/bloco
function categoriaDoFiltro() {
  if (filtroCat !== undefined) return filtroCat;
  const b = bloco();
  return (b.com_abas ? b.abas[abaAtual]?.categoria_id : b.botao_categoria_id) || 0;
}

function htmlFiltroCategorias() {
  const atual = categoriaDoFiltro();
  const usadas = dados.categorias.filter((c) => dados.produtos.some((p) => p.categoria_id === c.id));
  return [{ id: 0, nome: "Todas" }, ...usadas].map((c) =>
    `<button type="button" class="chip ${c.id === atual ? "ativo" : ""}" data-filtro-cat="${c.id}" aria-pressed="${c.id === atual}">${esc(c.nome)}</button>`).join("");
}

// Todos os produtos da categoria (ou da busca), menos os que já estão na lista.
// Os que aparecem na loja vêm primeiro; escondidos e esgotados ficam no fim, marcados.
function htmlResultados() {
  const lista = listaAtual() || [];
  const termo = normalizar(busca).trim();
  const cat = categoriaDoFiltro();
  const disponivel = (p) => p.visivel && estoqueTotal(p) > 0;
  const achados = dados.produtos
    .filter((p) => !lista.includes(p.id))
    .filter((p) => (termo ? normalizar(p.nome).includes(termo) : true))
    .filter((p) => (termo || !cat ? true : p.categoria_id === cat))
    .sort((a, b) => disponivel(b) - disponivel(a) || b.id - a.id);
  if (!achados.length) return `<p class="pi-sem-resultado">${termo ? "Nenhum produto com esse nome." : "Nenhum produto para adicionar nesta categoria."}</p>`;
  return achados.map((p) => {
    const foto = fotoDe(p);
    const selo = !p.visivel ? "Escondido" : estoqueTotal(p) <= 0 ? "Esgotado" : "";
    return `<button type="button" class="pi-item ${selo ? "indisponivel" : ""}" data-adicionar="${p.id}" aria-label="Adicionar ${esc(p.nome)}">
      <span class="pi-item-foto">${foto ? `<img src="${esc(foto)}" alt="" loading="lazy">` : ""}${selo ? `<span class="pi-selo">${selo}</span>` : ""}<span class="pi-item-mais" aria-hidden="true">+</span></span>
      <span class="pi-item-nome">${esc(p.nome)}</span>
      <span class="pi-preco">${formatarPreco(Number(p.preco))}</span>
    </button>`;
  }).join("");
}

function renderizarEditor() {
  const b = bloco();
  if (!b) { editor.innerHTML = '<p class="vazio">Nenhum bloco.</p>'; return; }
  const editavel = podeEditar();
  if (b.com_abas && abaAtual >= b.abas.length) abaAtual = Math.max(0, b.abas.length - 1);
  editor.innerHTML = `
    <div class="cat-cabecalho">
      <div><h2>${esc(b.titulo || "Sem título")}</h2><span class="subtitulo">${LADO[b.id] || ""}</span></div>
      <div class="pi-acoes">
        <a class="botao botao-contorno" href="./" target="_blank" rel="noopener">Ver a loja ↗</a>
        ${editavel ? `<button type="button" class="botao botao-principal" data-acao="salvar" ${algoMudou() ? "" : "disabled"}>Salvar</button>` : ""}
      </div>
    </div>
    <div class="pi-cima">${htmlFoto(b, editavel)}${htmlTextos(b, editavel)}</div>
    ${htmlAbas(b, editavel)}
    ${htmlProdutos(b, editavel)}`;
  mostrarPosicao();
}

// depois de digitar: só atualiza o que depende do texto, sem redesenhar (não perde o foco)
function aposDigitar() {
  renderizarBlocos();
  const salvar = editor.querySelector('[data-acao="salvar"]');
  if (salvar) salvar.disabled = !algoMudou();
  const titulo = editor.querySelector(".cat-cabecalho h2");
  if (titulo) titulo.textContent = bloco().titulo || "Sem título";
  if (bloco().com_abas) {
    const chip = editor.querySelector(`[data-aba-inicio="${abaAtual}"]`);
    if (chip) chip.textContent = bloco().abas[abaAtual]?.nome || "";
  }
}

// ---------- Ações ----------

async function salvar(botao) {
  const alterados = rascunho.filter(mudou);
  if (!alterados.length) return;
  for (const b of alterados) {
    if (b.com_abas && b.abas.some((a) => !a.nome.trim())) { toast("Dê um nome para cada aba.", "erro"); return; }
  }
  botao.disabled = true;
  botao.textContent = "Salvando…";
  try {
    for (const b of alterados) {
      await salvarBlocoInicial(b);
      const i = salvos.findIndex((s) => s.id === b.id);
      salvos[i] = copia(b);
    }
    toast("Página inicial salva. A loja já mostra.");
  } catch (erro) {
    console.error(erro);
    toast(`Não foi possível salvar: ${erro.message || erro}`, "erro");
  }
  renderizar();
}

let alvoDoArquivo = "bloco";   // de quem é a foto que está sendo escolhida

async function trocarFoto(original) {
  const b = donoDaFoto(alvoDoArquivo);
  if (!b) return;
  const botao = editor.querySelector(`[data-alvo="${alvoDoArquivo}"] [data-acao="trocar-foto"]`);
  if (botao) { botao.disabled = true; botao.textContent = "Enviando…"; }
  try {
    b.foto_url = await enviarFoto(original, { pasta: "inicio/", ladoMaximo: 1800 });
    b.foto_posicao = b.foto_posicao_celular = "50% 50%";
    toast("Foto enviada. Arraste para ajustar e clique em Salvar.");
  } catch (erro) {
    console.error(erro);
    toast(`Não foi possível enviar a foto: ${erro.message || erro}`, "erro");
  }
  renderizar();
}

function aoClicar(e) {
  const blocoBotao = e.target.closest("[data-bloco]");
  if (blocoBotao) {
    escolhido = Number(blocoBotao.dataset.bloco); abaAtual = 0; busca = ""; filtroCat = undefined;
    renderizar();
    return;
  }
  if (!podeEditar() && !e.target.closest("[data-aba-inicio]")) return;
  const b = bloco();

  const chipAba = e.target.closest("[data-aba-inicio]");
  if (chipAba) { abaAtual = Number(chipAba.dataset.abaInicio); busca = ""; filtroCat = undefined; renderizarEditor(); return; }

  const acao = e.target.closest("[data-acao]")?.dataset.acao;
  if (acao === "salvar") { salvar(e.target.closest("[data-acao]")); return; }
  if (acao === "trocar-foto") { alvoDoArquivo = alvoDe(e.target); arquivo.value = ""; arquivo.click(); return; }
  if (acao === "tirar-foto") {
    Object.assign(donoDaFoto(alvoDe(e.target)), { foto_url: null, foto_posicao: "50% 50%", foto_posicao_celular: "50% 50%" });
    renderizar();
    return;
  }
  if (acao === "centralizar-foto") {
    ["pc", "cel"].forEach((tipo) => definirPosicao(alvoDe(e.target), tipo, 50, 50));
    aposDigitar();
    return;
  }
  if (acao === "nova-aba") {
    b.abas.push({ nome: "Nova aba", categoria_id: null, foto_url: null, foto_posicao: "50% 50%", foto_posicao_celular: "50% 50%", produtos: [] });
    abaAtual = b.abas.length - 1;
    renderizar();
    editor.querySelector("#pi-aba-nome")?.select();
    return;
  }
  if (acao === "aba-esquerda" || acao === "aba-direita") {
    const j = abaAtual + (acao === "aba-direita" ? 1 : -1);
    if (j < 0 || j >= b.abas.length) return;
    [b.abas[abaAtual], b.abas[j]] = [b.abas[j], b.abas[abaAtual]];
    abaAtual = j;
    renderizar();
    return;
  }
  if (acao === "tirar-aba") { b.abas.splice(abaAtual, 1); abaAtual = Math.max(0, abaAtual - 1); renderizar(); return; }

  const lista = listaAtual();
  const mover = e.target.closest("[data-mover]");
  if (mover && lista) {
    const i = Number(mover.dataset.mover), j = i + Number(mover.dataset.direcao);
    [lista[i], lista[j]] = [lista[j], lista[i]];
    renderizar();
    return;
  }
  const tirar = e.target.closest("[data-tirar]");
  if (tirar && lista) { lista.splice(Number(tirar.dataset.tirar), 1); renderizar(); return; }
  const adicionar = e.target.closest("[data-adicionar]");
  if (adicionar && lista) {
    lista.push(Number(adicionar.dataset.adicionar));
    renderizar();
    return;
  }
  const filtro = e.target.closest("[data-filtro-cat]");
  if (filtro) {
    filtroCat = Number(filtro.dataset.filtroCat);
    busca = "";
    renderizarEditor();
  }
}

function aoDigitar(e) {
  const b = bloco();
  if (!b || !podeEditar()) return;
  if (e.target.id === "pi-busca") {
    // só ao digitar: o "change" (ao sair do campo) chega no meio do clique num
    // resultado; redesenhar ali troca o botão e o clique se perde
    if (e.type !== "input" || e.target.value === busca) return;
    busca = e.target.value;
    document.getElementById("pi-resultados").innerHTML = htmlResultados();
    return;
  }
  const campo = e.target.dataset.campo;
  if (campo) {
    b[campo] = campo === "botao_categoria_id" ? (e.target.value ? Number(e.target.value) : null) : e.target.value;
    aposDigitar();
    return;
  }
  const campoAba = e.target.dataset.abaCampo;
  if (campoAba && b.abas[abaAtual]) {
    b.abas[abaAtual][campoAba] = campoAba === "categoria_id" ? (e.target.value ? Number(e.target.value) : null) : e.target.value;
    aposDigitar();
  }
}

export function configurarPaginaInicial() {
  configurarArrastar();
  listaBlocos.addEventListener("click", aoClicar);
  editor.addEventListener("click", aoClicar);
  editor.addEventListener("input", aoDigitar);
  editor.addEventListener("change", aoDigitar);
  arquivo.addEventListener("change", () => { if (arquivo.files[0]) trocarFoto(arquivo.files[0]); });
  // Enter na busca adiciona o primeiro resultado
  editor.addEventListener("keydown", (e) => {
    if (e.target.id === "pi-busca" && e.key === "Enter") {
      e.preventDefault();
      editor.querySelector("[data-adicionar]")?.click();
    }
  });
  // avisa antes de sair com alterações não salvas
  window.addEventListener("beforeunload", (e) => {
    if (carregado && algoMudou()) { e.preventDefault(); e.returnValue = ""; }
  });
}
