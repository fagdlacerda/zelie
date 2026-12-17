// Aba Produtos: lista com filtro por categoria, busca e situação; editar, mostrar/esconder e excluir.

import { alterarVisibilidade, excluirProduto } from "../api/produtos.js";
import { esc } from "../comum/formato.js";
import { toast } from "../comum/toast.js";
import { dados, carregar, podeEditar } from "./estado.js";
import { estoqueTotal, faixaPreco, resumoEstoque, fotoDoProduto } from "./calculos.js";
import { miniatura, confirmarComSegundoClique } from "./ui.js";
import { abrirFormulario } from "./formulario.js";

const lista = document.getElementById("lista-produtos");
const chipsCategorias = document.getElementById("categorias-produtos");
let categoriaEscolhida = null;   // id da categoria (null = todas)

// Fileira "Tudo · Maquiagem (12) · Acessórios (3)…", como na loja.
function renderizarCategorias() {
  const qtd = (id) => dados.produtos.filter((p) => p.categoria_id === id).length;
  if (categoriaEscolhida !== null && !dados.categorias.some((c) => c.id === categoriaEscolhida)) categoriaEscolhida = null;
  const chip = (id, nome, n) =>
    `<button type="button" class="chip chip-pequeno ${categoriaEscolhida === id ? "ativo" : ""}" data-categoria="${id ?? ""}">${esc(nome)}<span class="chip-qtd">${n}</span></button>`;
  chipsCategorias.innerHTML = chip(null, "Tudo", dados.produtos.length) +
    dados.categorias.map((c) => chip(c.id, c.nome, qtd(c.id))).join("");
}

export function renderizarProdutos() {
  renderizarCategorias();
  const busca = document.getElementById("busca-produtos").value.trim().toLowerCase();
  const filtro = document.getElementById("filtro-produtos").value;

  const filtrados = dados.produtos.filter((p) => {
    if (busca && !p.nome.toLowerCase().includes(busca)) return false;
    if (categoriaEscolhida !== null && p.categoria_id !== categoriaEscolhida) return false;
    if (filtro === "visiveis") return p.visivel;
    if (filtro === "ocultos") return !p.visivel;
    if (filtro === "esgotados") return estoqueTotal(p) === 0;
    return true;
  });

  if (dados.produtos.length === 0) {
    lista.innerHTML = podeEditar()
      ? '<p class="vazio">Nenhum produto ainda. Clique em <strong>+ Novo produto</strong>.</p>'
      : '<p class="vazio">Nenhum produto ainda.</p>';
    return;
  }
  if (filtrados.length === 0) {
    lista.innerHTML = '<p class="vazio">Nenhum produto com esse filtro.</p>';
    return;
  }

  lista.innerHTML = filtrados.map((p) => {
    const total = estoqueTotal(p);
    const selos = [];
    if (!p.visivel) selos.push('<span class="selo-admin oculto">Escondido</span>');
    if (!(Number(p.preco) > 0)) selos.push('<span class="selo-admin alerta">Sem preço</span>');
    if (total === 0) selos.push('<span class="selo-admin alerta">Esgotado</span>');
    return `
      <div class="item-admin ${p.visivel ? "" : "item-oculto"}">
        <div class="miniatura">${miniatura(fotoDoProduto(p), p.nome)}</div>
        <div>
          <h3>${esc(p.nome)} ${selos.join(" ")}</h3>
          <div class="item-meta">${esc(p.categorias?.nome || "Sem categoria")} · ${faixaPreco(p)}</div>
          <div class="item-meta">${esc(resumoEstoque(p))}</div>
        </div>
        <div class="item-acoes">${podeEditar() ? `
          <button class="botao botao-contorno botao-pequeno" type="button" data-editar="${p.id}">Editar</button>
          <button class="botao botao-contorno botao-pequeno" type="button" data-visivel="${p.id}">${p.visivel ? "Esconder" : "Mostrar na loja"}</button>
          <button class="botao botao-perigo botao-pequeno" type="button" data-excluir="${p.id}">Excluir</button>` : ""}
        </div>
      </div>`;
  }).join("");
}

async function trocarVisibilidade(botao) {
  const p = dados.produtos.find((x) => x.id === Number(botao.dataset.visivel));
  if (!p.visivel && !(Number(p.preco) > 0)) {
    toast("Defina o preço de venda antes de mostrar na loja (botão Editar).", "erro");
    return;
  }
  botao.disabled = true;
  try {
    await alterarVisibilidade(p.id, !p.visivel);
  } catch (erro) {
    toast(`Erro: ${erro.message}`, "erro");
    botao.disabled = false;
    return;
  }
  toast(p.visivel ? `"${p.nome}" escondido da loja.` : `"${p.nome}" agora aparece na loja.`);
  await carregar();
}

async function excluir(botao) {
  if (!confirmarComSegundoClique(botao, "Confirmar exclusão?")) return;
  const p = dados.produtos.find((x) => x.id === Number(botao.dataset.excluir));
  botao.disabled = true;
  try {
    await excluirProduto(p);
  } catch (erro) {
    console.error(erro);
    toast(`Não foi possível excluir: ${erro.message}`, "erro");
    botao.disabled = false;
    return;
  }
  toast(`"${p.nome}" excluído.`);
  await carregar();
}

export function configurarProdutos() {
  document.getElementById("busca-produtos").addEventListener("input", renderizarProdutos);
  document.getElementById("filtro-produtos").addEventListener("change", renderizarProdutos);
  chipsCategorias.addEventListener("click", (e) => {
    const botao = e.target.closest("[data-categoria]");
    if (!botao) return;
    categoriaEscolhida = botao.dataset.categoria ? Number(botao.dataset.categoria) : null;
    renderizarProdutos();
  });
  document.getElementById("botao-novo").addEventListener("click", () => abrirFormulario(null));

  lista.addEventListener("click", async (e) => {
    const editar = e.target.closest("[data-editar]");
    if (editar) { abrirFormulario(dados.produtos.find((p) => p.id === Number(editar.dataset.editar))); return; }

    const visivel = e.target.closest("[data-visivel]");
    if (visivel) { await trocarVisibilidade(visivel); return; }

    const botaoExcluir = e.target.closest("[data-excluir]");
    if (botaoExcluir) await excluir(botaoExcluir);
  });
}
