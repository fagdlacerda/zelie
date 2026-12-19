// Aba Produtos: grade de cartões (foto, nome, preço, estoque) com filtro por tipo,
// busca, situação e ordem. Clicar num cartão abre a edição; mostrar/esconder e
// excluir ficam lá dentro.

import { esc } from "../comum/formato.js";
import { dados, podeEditar } from "./estado.js";
import { marcas, estoqueTotal, faixaPreco, fotoDoProduto } from "./calculos.js";
import { miniatura } from "./ui.js";
import { abrirFormulario } from "./formulario.js";

const grade = document.getElementById("lista-produtos");
const chipsCategorias = document.getElementById("categorias-produtos");
let categoriaEscolhida = null;   // id da categoria (null = todas)

const ESTOQUE_BAIXO = 2;
const precoMaximo = (p) => Math.max(Number(p.preco) || 0, ...(p.variacoes || []).map((v) => Number(v.preco) || 0));

// "120 produtos · 99 aparecem na loja" (subtítulo da aba)
export function resumoProdutos() {
  const total = dados.produtos.length;
  const naLoja = dados.produtos.filter((p) => p.visivel).length;
  return `${total} produto${total === 1 ? "" : "s"} · ${naLoja} aparece${naLoja === 1 ? "" : "m"} na loja`;
}

// Pílulas "Todos 120 · Pijamas 28 · ..." (categorias vazias não aparecem)
function renderizarCategorias() {
  const qtd = (id) => dados.produtos.filter((p) => p.categoria_id === id).length;
  if (categoriaEscolhida !== null && !dados.categorias.some((c) => c.id === categoriaEscolhida && qtd(c.id) > 0)) {
    categoriaEscolhida = null;
  }
  const pilula = (id, nome, n) =>
    `<button type="button" class="chip ${categoriaEscolhida === id ? "ativo" : ""}" aria-pressed="${categoriaEscolhida === id}" data-categoria="${id ?? ""}">${esc(nome)}<span class="chip-qtd">${n}</span></button>`;
  const comProdutos = dados.categorias.map((c) => [c, qtd(c.id)]).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);
  chipsCategorias.innerHTML = pilula(null, "Todos", dados.produtos.length) +
    comProdutos.map(([c, n]) => pilula(c.id, c.nome, n)).join("");
}

// "sem" = produtos sem marca informada; as marcas vão com "m:" na frente
function renderizarMarcas() {
  const select = document.getElementById("marca-produtos");
  const atual = select.value;
  select.innerHTML = '<option value="">Todas as marcas</option>' +
    marcas().map((m) => `<option value="m:${esc(m)}">${esc(m)}</option>`).join("") + '<option value="sem">Sem marca</option>';
  select.value = atual;
  if (select.selectedIndex < 0) select.value = "";
}

function textoEstoque(p) {
  const total = estoqueTotal(p);
  if (total === null) return ["sem controle", ""];
  if (total === 0) return ["Esgotado", "estoque-zero"];
  return [`${total} em estoque`, total <= ESTOQUE_BAIXO ? "estoque-baixo" : ""];
}

export function cartaoProduto(p) {
  const [estoque, classeEstoque] = textoEstoque(p);
  const temPreco = faixaPreco(p) !== "sem preço";
  const editavel = podeEditar();
  const tag = editavel ? "button" : "div";
  return `
    <${tag} ${editavel ? `type="button" data-editar="${p.id}" aria-label="Editar ${esc(p.nome)}"` : ""} class="cartao-produto ${p.visivel ? "" : "escondido"}">
      <span class="cartao-foto">
        ${miniatura(fotoDoProduto(p), p.nome)}
        ${p.visivel ? "" : '<span class="selo-admin oculto">Escondido</span>'}
        ${editavel ? '<span class="cartao-editar" aria-hidden="true">Editar</span>' : ""}
      </span>
      <span class="cartao-nome">${esc(p.nome)}</span>
      <span class="cartao-linha">
        <span class="${temPreco ? "cartao-preco" : "sem-valor"}">${temPreco ? faixaPreco(p) : "sem preço"}</span>
        <span class="cartao-estoque ${classeEstoque}">${estoque}</span>
      </span>
    </${tag}>`;
}

export function renderizarProdutos() {
  renderizarCategorias();
  renderizarMarcas();
  const marca = document.getElementById("marca-produtos").value;
  const busca = document.getElementById("busca-produtos").value.trim().toLowerCase();
  const filtro = document.getElementById("filtro-produtos").value;
  const ordem = document.getElementById("ordem-produtos").value;

  const filtrados = dados.produtos.filter((p) => {
    if (busca && !`${p.nome} ${p.marca || ""}`.toLowerCase().includes(busca)) return false;
    if (marca && (marca === "sem" ? p.marca : `m:${p.marca}` !== marca)) return false;
    if (categoriaEscolhida !== null && p.categoria_id !== categoriaEscolhida) return false;
    const total = estoqueTotal(p);
    if (filtro === "visiveis") return p.visivel;
    if (filtro === "ocultos") return !p.visivel;
    if (filtro === "sem-foto") return !fotoDoProduto(p);
    if (filtro === "esgotados") return total === 0;
    if (filtro === "baixo") return total !== null && total > 0 && total <= ESTOQUE_BAIXO;
    return true;
  });

  // a lista já vem do banco da mais nova para a mais antiga ("Mais recentes")
  if (ordem === "nome") filtrados.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  if (ordem === "estoque") filtrados.sort((a, b) => (estoqueTotal(a) ?? Infinity) - (estoqueTotal(b) ?? Infinity));
  if (ordem === "preco") filtrados.sort((a, b) => precoMaximo(b) - precoMaximo(a));

  if (!document.getElementById("aba-produtos").hidden) {
    document.getElementById("subtitulo-aba").textContent = resumoProdutos();
  }

  const resumo = document.getElementById("resumo-produtos");
  const nomeCategoria = dados.categorias.find((c) => c.id === categoriaEscolhida)?.nome;
  const dica = podeEditar() ? " · clique em um para editar" : "";
  resumo.textContent = filtrados.length === dados.produtos.length
    ? `Mostrando todos os ${filtrados.length} produtos${dica}`
    : `Mostrando ${filtrados.length}${nomeCategoria ? ` em ${nomeCategoria}` : ""}${dica}`;

  if (dados.produtos.length === 0) {
    resumo.textContent = "";
    grade.innerHTML = podeEditar()
      ? '<p class="vazio">Nenhum produto ainda. Clique em <strong>+ Novo produto</strong>.</p>'
      : '<p class="vazio">Nenhum produto ainda.</p>';
    return;
  }
  grade.innerHTML = filtrados.length ? filtrados.map(cartaoProduto).join("") : '<p class="vazio">Nenhum produto com esse filtro.</p>';
}

export function configurarProdutos() {
  document.getElementById("busca-produtos").addEventListener("input", renderizarProdutos);
  document.getElementById("filtro-produtos").addEventListener("change", renderizarProdutos);
  document.getElementById("marca-produtos").addEventListener("change", renderizarProdutos);
  document.getElementById("ordem-produtos").addEventListener("change", renderizarProdutos);
  chipsCategorias.addEventListener("click", (e) => {
    const botao = e.target.closest("[data-categoria]");
    if (!botao) return;
    categoriaEscolhida = botao.dataset.categoria ? Number(botao.dataset.categoria) : null;
    renderizarProdutos();
  });
  document.getElementById("botao-novo").addEventListener("click", () => abrirFormulario(null));

  grade.addEventListener("click", (e) => {
    const editar = e.target.closest("[data-editar]");
    if (editar) abrirFormulario(dados.produtos.find((p) => p.id === Number(editar.dataset.editar)));
  });
}

