// Aba Categorias: lista à esquerda (com quantos produtos cada uma tem); clicar
// mostra à direita a categoria: renomear, excluir (só vazia), peso padrão e itens
// por caixa (usados no frete) e os produtos dela, na ordem da loja
// (ordem-categoria.js; clicar no nome abre a edição).

import { criarCategoria, excluirCategoria, alterarCategoria } from "../api/categorias.js";
import { esc } from "../comum/formato.js";
import { toast } from "../comum/toast.js";
import { dados, carregar, podeEditar } from "./estado.js";
import { confirmarComSegundoClique } from "./ui.js";
import { abrirFormulario } from "./formulario.js";
import { configurarOrdem, htmlProdutosDaCategoria } from "./ordem-categoria.js";

const lista = document.getElementById("lista-categorias");
const detalhe = document.getElementById("detalhe-categoria");
let escolhida = null;     // id da categoria aberta
let renomeando = false;

const produtosDa = (id) => dados.produtos.filter((p) => p.categoria_id === id);

function renderizarLista() {
  lista.innerHTML = dados.categorias.map((c) => {
    const marcada = c.id === escolhida;
    return `<button type="button" class="cat-item ${marcada ? "ativo" : ""}" role="option" aria-selected="${marcada}" data-categoria="${c.id}">
      <span>${esc(c.nome)}</span><span class="cat-qtd">${produtosDa(c.id).length}</span></button>`;
  }).join("");
}

function renderizarDetalhe() {
  const c = dados.categorias.find((x) => x.id === escolhida);
  if (!c) { detalhe.innerHTML = '<p class="vazio">Nenhuma categoria ainda. Crie a primeira ao lado.</p>'; return; }
  const ps = produtosDa(c.id);
  const naLoja = ps.filter((p) => p.visivel).length;
  const editavel = podeEditar();

  const titulo = renomeando
    ? `<form class="cat-renomear" id="form-renomear">
        <input id="novo-nome-categoria" value="${esc(c.nome)}" maxlength="40" aria-label="Novo nome" required>
        <button class="botao botao-escuro botao-pequeno" type="submit">Salvar</button>
        <button class="botao botao-contorno botao-pequeno" type="button" data-acao="cancelar-renomear">Cancelar</button>
      </form>`
    : `<h2>${esc(c.nome)}</h2>`;

  const acoes = editavel && !renomeando ? `
    <div class="cat-acoes">
      <button type="button" class="link-acao" data-acao="renomear">Renomear</button>
      <button type="button" class="botao botao-contorno cat-excluir" data-acao="excluir" ${ps.length ? 'disabled title="Mova ou exclua os produtos desta categoria antes"' : ""}>Excluir</button>
    </div>` : "";

  const valor = (v) => (v === null || v === undefined ? "" : v);
  const frete = `
    <div class="cat-frete">
      <div class="campo"><label for="cat-peso">Peso padrão (g)</label>
        <input id="cat-peso" type="number" min="1" step="1" inputmode="numeric" value="${valor(c.peso_g)}" ${editavel ? "" : "disabled"}></div>
      <div class="campo"><label for="cat-caixa">Itens por caixa</label>
        <input id="cat-caixa" type="number" min="1" step="1" inputmode="numeric" value="${valor(c.itens_por_caixa)}" ${editavel ? "" : "disabled"}></div>
      <p class="campo-ajuda">Usados no cálculo do frete. O produto pode ter peso próprio na tela de editar.</p>
    </div>`;

  const produtos = ps.length
    ? htmlProdutosDaCategoria(c.id)
    : `<div class="cat-vazia">
        <span>Nenhum produto nesta categoria.</span>
        ${editavel ? `<p class="campo-ajuda">Dá para excluir a categoria, ou criar um produto já dentro dela.</p>
        <button type="button" class="botao botao-escuro" data-acao="novo-produto">+ Novo produto aqui</button>` : ""}
      </div>`;

  detalhe.innerHTML = `
    <div class="cat-cabecalho">
      <div>${titulo}<span class="subtitulo">${ps.length ? `${ps.length} produto${ps.length === 1 ? "" : "s"} · ${naLoja} aparece${naLoja === 1 ? "" : "m"} na loja` : "Nenhum produto"}</span></div>
      ${acoes}
    </div>
    ${frete}
    <div class="cat-produtos">
      ${ps.length ? "" : '<span class="rotulo-pequeno">Produtos nesta categoria</span>'}
      ${produtos}
    </div>`;
  if (renomeando) document.getElementById("novo-nome-categoria").select();
}

export function renderizarCategorias() {
  if (!dados.categorias.some((c) => c.id === escolhida)) {
    // começa pela que tem mais produtos
    const [primeira] = [...dados.categorias].sort((a, b) => produtosDa(b.id).length - produtosDa(a.id).length);
    escolhida = primeira ? primeira.id : null;
  }
  renderizarLista();
  renderizarDetalhe();
}

async function aoCriar(e) {
  e.preventDefault();
  const input = document.getElementById("nova-categoria");
  const nome = input.value.trim();
  if (!nome) return;
  if (dados.categorias.some((c) => c.nome.toLowerCase() === nome.toLowerCase())) {
    toast("Essa categoria já existe.", "erro");
    return;
  }
  try {
    await criarCategoria(nome);
  } catch (erro) {
    toast(`Erro: ${erro.message}`, "erro");
    return;
  }
  input.value = "";
  toast(`Categoria "${nome}" criada.`);
  await carregar();
  const nova = dados.categorias.find((c) => c.nome === nome);
  if (nova) { escolhida = nova.id; renderizarCategorias(); }
}

async function aoRenomear(e) {
  e.preventDefault();
  const c = dados.categorias.find((x) => x.id === escolhida);
  const nome = document.getElementById("novo-nome-categoria").value.trim();
  if (!nome || nome === c.nome) { renomeando = false; renderizarDetalhe(); return; }
  if (dados.categorias.some((x) => x.id !== c.id && x.nome.toLowerCase() === nome.toLowerCase())) {
    toast("Já existe uma categoria com esse nome.", "erro");
    return;
  }
  try {
    await alterarCategoria(c.id, { nome });
  } catch (erro) {
    toast(`Erro: ${erro.message}`, "erro");
    return;
  }
  renomeando = false;
  toast(`Agora se chama "${nome}".`);
  await carregar();
}

async function aoExcluir(botao) {
  if (!confirmarComSegundoClique(botao, "Clique de novo para excluir")) return;
  try {
    await excluirCategoria(escolhida);
  } catch (erro) {
    toast(erro.code === "23503" ? "Ainda há produtos nessa categoria." : `Erro: ${erro.message}`, "erro");
    return;
  }
  toast("Categoria excluída.");
  escolhida = null;
  await carregar();
}

// peso / itens por caixa: salva ao sair do campo
async function aoMudarFrete(e) {
  if (!["cat-peso", "cat-caixa"].includes(e.target.id)) return;
  const c = dados.categorias.find((x) => x.id === escolhida);
  const coluna = e.target.id === "cat-peso" ? "peso_g" : "itens_por_caixa";
  const texto = e.target.value.trim();
  const numero = texto === "" ? null : Number(texto);
  if (numero !== null && !(Number.isInteger(numero) && numero > 0)) {
    toast("Use um número inteiro maior que zero (ou deixe vazio).", "erro");
    e.target.value = c[coluna] ?? "";
    return;
  }
  if (numero === c[coluna]) return;
  try {
    await alterarCategoria(c.id, { [coluna]: numero });
  } catch (erro) {
    toast(`Erro: ${erro.message}`, "erro");
    e.target.value = c[coluna] ?? "";
    return;
  }
  c[coluna] = numero;
  toast(coluna === "peso_g" ? "Peso padrão salvo." : "Itens por caixa salvo.");
}

export function configurarCategorias() {
  document.getElementById("form-categoria").addEventListener("submit", aoCriar);
  lista.addEventListener("click", (e) => {
    const b = e.target.closest("[data-categoria]");
    if (!b) return;
    escolhida = Number(b.dataset.categoria);
    renomeando = false;
    renderizarLista();
    renderizarDetalhe();
  });
  detalhe.addEventListener("click", (e) => {
    const cartao = e.target.closest("[data-editar]");
    if (cartao) { abrirFormulario(dados.produtos.find((p) => p.id === Number(cartao.dataset.editar))); return; }
    const b = e.target.closest("[data-acao]");
    if (!b || b.disabled) return;
    if (b.dataset.acao === "renomear") { renomeando = true; renderizarDetalhe(); }
    if (b.dataset.acao === "cancelar-renomear") { renomeando = false; renderizarDetalhe(); }
    if (b.dataset.acao === "excluir") aoExcluir(b);
    if (b.dataset.acao === "novo-produto") abrirFormulario(null, escolhida);
  });
  detalhe.addEventListener("submit", (e) => { if (e.target.id === "form-renomear") aoRenomear(e); });
  detalhe.addEventListener("change", aoMudarFrete);
  configurarOrdem({ elemento: detalhe, categoria: () => escolhida, redesenhar: renderizarDetalhe });
}
