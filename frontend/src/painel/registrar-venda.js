// Janela "Registrar venda": vários itens, preço ajustável, baixa o estoque no banco.

import { registrarVenda } from "../api/vendas.js";
import { esc, formatarPreco, dataLocal } from "../comum/formato.js";
import { ordenarVariacoes, rotuloVariacao, precoDe } from "../comum/produto.js";
import { toast } from "../comum/toast.js";
import { dados, carregar, podeEditar } from "./estado.js";
import { estoqueTotal } from "./calculos.js";
import { lerNumero } from "./ui.js";
import { carregarVendas, abaVendasVisivel } from "./vendas.js";

const janelaVenda = document.getElementById("janela-venda");
const itensVenda = document.getElementById("itens-venda");

function abrir() {
  if (!podeEditar()) return;
  document.getElementById("form-venda").reset();
  document.getElementById("v-data").value = dataLocal();
  document.getElementById("venda-erro").textContent = "";
  itensVenda.innerHTML = "";
  adicionarItem();
  janelaVenda.showModal();
}

function opcoesProdutoHtml() {
  return '<option value="">Escolha o produto…</option>' + dados.categorias.map((c) => {
    const ps = dados.produtos.filter((p) => p.categoria_id === c.id);
    if (!ps.length) return "";
    return `<optgroup label="${esc(c.nome)}">${ps.map((p) => {
      const total = estoqueTotal(p);
      const aviso = total === 0 ? " (esgotado)" : p.visivel ? "" : " (escondido)";
      return `<option value="${p.id}" ${total === 0 ? "disabled" : ""}>${esc(p.nome)}${aviso}</option>`;
    }).join("")}</optgroup>`;
  }).join("");
}

function adicionarItem() {
  const linha = document.createElement("div");
  linha.className = "item-venda";
  linha.innerHTML = `
    <label class="iv-produto"><span>Produto</span><select data-campo="produto">${opcoesProdutoHtml()}</select></label>
    <label class="iv-opcao" hidden><span>Opção</span><select data-campo="opcao"></select></label>
    <label class="iv-qtd"><span>Qtd</span><input type="number" min="1" step="1" value="1" data-campo="qtd"></label>
    <label class="iv-preco"><span>Preço un. (R$)</span><input type="number" min="0" step="0.01" data-campo="preco"></label>
    <div class="iv-subtotal"><span>Subtotal</span><strong data-subtotal>R$ 0,00</strong></div>
    <button type="button" class="remover-linha" aria-label="Remover item" title="Remover">×</button>`;
  itensVenda.appendChild(linha);
  atualizarTotal();
}

function produtoDaLinha(linha) {
  return dados.produtos.find((p) => p.id === Number(linha.querySelector('[data-campo="produto"]').value));
}

function variacaoDaLinha(linha, p) {
  const id = Number(linha.querySelector('[data-campo="opcao"]').value);
  return p && id ? p.variacoes.find((v) => v.id === id) : null;
}

function aoMudarItem(e) {
  const linha = e.target.closest(".item-venda");
  if (!linha) return;
  const p = produtoDaLinha(linha);
  const campoOpcao = linha.querySelector(".iv-opcao");
  const selOpcao = linha.querySelector('[data-campo="opcao"]');
  const inputPreco = linha.querySelector('[data-campo="preco"]');
  const inputQtd = linha.querySelector('[data-campo="qtd"]');

  if (e.target.dataset.campo === "produto") {
    const vs = p ? ordenarVariacoes(p.variacoes) : [];
    campoOpcao.hidden = vs.length === 0;
    selOpcao.innerHTML = vs.length
      ? (vs.length > 1 ? '<option value="">Escolha…</option>' : "") + vs.map((v) =>
          `<option value="${v.id}" ${v.estoque > 0 ? "" : "disabled"}>${esc(rotuloVariacao(v) || "Unidade")} — ${v.estoque} em estoque</option>`).join("")
      : "";
    const v = variacaoDaLinha(linha, p);
    inputPreco.value = p ? precoDe(p, v).toFixed(2) : "";
    inputQtd.max = v ? v.estoque : "";
  }
  if (e.target.dataset.campo === "opcao") {
    const v = variacaoDaLinha(linha, p);
    if (p) inputPreco.value = precoDe(p, v).toFixed(2);
    inputQtd.max = v ? v.estoque : "";
  }
  atualizarTotal();
}

function atualizarTotal() {
  let total = 0;
  itensVenda.querySelectorAll(".item-venda").forEach((linha) => {
    const qtd = Number(linha.querySelector('[data-campo="qtd"]').value) || 0;
    const preco = lerNumero(linha.querySelector('[data-campo="preco"]')) || 0;
    linha.querySelector("[data-subtotal]").textContent = formatarPreco(qtd * preco);
    total += qtd * preco;
  });
  document.getElementById("venda-total").textContent = formatarPreco(total);
}

// Lê e valida os itens. Devolve { itens } ou { erro }.
function lerItens() {
  const itens = [];
  for (const linha of itensVenda.querySelectorAll(".item-venda")) {
    const p = produtoDaLinha(linha);
    if (!p) continue;
    const temOpcoes = (p.variacoes || []).length > 0;
    const v = variacaoDaLinha(linha, p);
    const qtd = parseInt(linha.querySelector('[data-campo="qtd"]').value, 10);
    const preco = lerNumero(linha.querySelector('[data-campo="preco"]'));
    if (temOpcoes && !v) return { erro: `Escolha a opção de "${p.nome}".` };
    if (!(qtd > 0)) return { erro: `Quantidade inválida em "${p.nome}".` };
    if (v && qtd > v.estoque) return { erro: `"${p.nome}" (${rotuloVariacao(v)}) só tem ${v.estoque} em estoque.` };
    if (preco === null || preco < 0) return { erro: `Preço inválido em "${p.nome}".` };
    itens.push({ produto_id: p.id, variacao_id: v ? v.id : null, quantidade: qtd, preco_unitario: preco });
  }
  if (!itens.length) return { erro: "Adicione pelo menos um produto." };
  return { itens };
}

async function aoRegistrar(e) {
  e.preventDefault();
  const erro = document.getElementById("venda-erro");
  erro.textContent = "";

  const { itens, erro: problema } = lerItens();
  if (problema) { erro.textContent = problema; return; }

  const botao = document.getElementById("botao-confirmar-venda");
  botao.disabled = true;
  botao.textContent = "Registrando…";
  try {
    await registrarVenda({
      itens,
      data: document.getElementById("v-data").value || dataLocal(),
      canal: document.getElementById("v-canal").value,
      formaPagamento: document.getElementById("v-pagamento").value,
      cliente: document.getElementById("v-cliente").value.trim() || null,
      observacao: document.getElementById("v-obs").value.trim() || null,
    });
  } catch (falha) {
    console.error(falha);
    erro.textContent = falha.message;
    return;
  } finally {
    botao.disabled = false;
    botao.textContent = "Registrar e baixar estoque";
  }
  janelaVenda.close();
  toast("Venda registrada e estoque atualizado 💕");
  await carregar();
  if (abaVendasVisivel()) await carregarVendas();
}

export function configurarRegistrarVenda() {
  document.getElementById("botao-registrar-venda").addEventListener("click", abrir);
  document.getElementById("add-item-venda").addEventListener("click", adicionarItem);
  itensVenda.addEventListener("change", aoMudarItem);
  itensVenda.addEventListener("input", atualizarTotal);
  itensVenda.addEventListener("click", (e) => {
    if (!e.target.closest(".remover-linha")) return;
    e.target.closest(".item-venda").remove();
    if (!itensVenda.children.length) adicionarItem();
    atualizarTotal();
  });
  janelaVenda.addEventListener("click", (e) => {
    if (e.target === janelaVenda || e.target.closest("[data-fechar]")) janelaVenda.close();
  });
  document.getElementById("form-venda").addEventListener("submit", aoRegistrar);
}
