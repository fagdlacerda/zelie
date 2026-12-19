// Aba Vendas: período, resumo (faturamento, lucro, margem, ticket), lista, cancelar e CSV.

import { listarVendas, cancelarVenda } from "../api/vendas.js";
import { esc, formatarPreco, formatarPct, formatarData, dataLocal } from "../comum/formato.js";
import { toast } from "../comum/toast.js";
import { carregar, podeEditar } from "./estado.js";
import { confirmarComSegundoClique, baixarCSV, numCSV } from "./ui.js";

let vendas = [];
const abaVendas = document.getElementById("aba-vendas");

export function abaVendasVisivel() {
  return !abaVendas.hidden;
}

function intervaloVendas() {
  const tipo = document.getElementById("periodo-vendas").value;
  const hoje = new Date();
  const menosDias = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return d; };
  switch (tipo) {
    case "hoje": return [dataLocal(hoje), dataLocal(hoje)];
    case "7": return [dataLocal(menosDias(6)), dataLocal(hoje)];
    case "30": return [dataLocal(menosDias(29)), dataLocal(hoje)];
    case "mes-passado": {
      const ini = new Date(hoje.getFullYear(), hoje.getMonth() - 1, 1);
      const fim = new Date(hoje.getFullYear(), hoje.getMonth(), 0);
      return [dataLocal(ini), dataLocal(fim)];
    }
    case "tudo": return ["2000-01-01", "2999-12-31"];
    case "personalizado":
      return [document.getElementById("vendas-de").value || "2000-01-01",
              document.getElementById("vendas-ate").value || "2999-12-31"];
    default: return [dataLocal(new Date(hoje.getFullYear(), hoje.getMonth(), 1)), dataLocal(hoje)];
  }
}

export async function carregarVendas() {
  const [de, ate] = intervaloVendas();
  try {
    vendas = await listarVendas(de, ate);
  } catch (erro) {
    console.error(erro);
    toast("Erro ao carregar as vendas. Rode o supabase/02_seguranca_e_funcoes.sql atualizado.", "erro");
    return;
  }
  renderizarVendas();
}

function totaisVenda(v) {
  let total = 0, custo = 0, lucro = 0, semCusto = false;
  v.venda_itens.forEach((i) => {
    const bruto = i.quantidade * Number(i.preco_unitario);
    total += bruto;
    if (i.custo_unitario === null) { semCusto = true; return; }
    custo += i.quantidade * Number(i.custo_unitario);
    lucro += bruto - i.quantidade * Number(i.custo_unitario);
  });
  return { total, custo, lucro, semCusto };
}

function renderizarResumo() {
  const validas = vendas.filter((v) => !v.cancelada);
  let faturamento = 0, lucro = 0, faturamentoComCusto = 0, itens = 0;
  validas.forEach((v) => {
    const t = totaisVenda(v);
    faturamento += t.total;
    lucro += t.lucro;
    v.venda_itens.forEach((i) => {
      if (i.produto_id || i.descricao !== "Embrulho para presente") itens += i.quantidade;   // embrulho não é peça
      if (i.custo_unitario !== null) faturamentoComCusto += i.quantidade * Number(i.preco_unitario);
    });
  });
  const margem = faturamentoComCusto > 0 ? (lucro / faturamentoComCusto) * 100 : null;
  const ticket = validas.length ? faturamento / validas.length : 0;

  document.getElementById("resumo-vendas").innerHTML = `
    <div class="resumo-item"><span>Vendas</span><strong>${validas.length}</strong></div>
    <div class="resumo-item"><span>Itens vendidos</span><strong>${itens}</strong></div>
    <div class="resumo-item"><span>Faturamento</span><strong>${formatarPreco(faturamento)}</strong></div>
    <div class="resumo-item"><span>Lucro</span><strong>${formatarPreco(lucro)}</strong></div>
    <div class="resumo-item"><span>Margem</span><strong>${margem !== null ? formatarPct(margem) : "—"}</strong></div>
    <div class="resumo-item"><span>Ticket médio</span><strong>${formatarPreco(ticket)}</strong></div>`;
}

function renderizarVendas() {
  renderizarResumo();

  const tabela = document.getElementById("tabela-vendas");
  const cab = `<thead><tr><th>Data</th><th>Itens</th><th>Cliente</th><th>Canal · Pagamento</th>
    <th class="num">Total</th><th class="num">Lucro</th><th></th></tr></thead>`;
  if (!vendas.length) {
    tabela.innerHTML = `${cab}<tbody><tr><td colspan="7" class="vazio">Nenhuma venda neste período.
      ${podeEditar() ? "Use <strong>+ Registrar venda</strong> quando vender algo." : ""}</td></tr></tbody>`;
    return;
  }
  tabela.innerHTML = cab + "<tbody>" + vendas.map((v) => {
    const t = totaisVenda(v);
    const itensHtml = v.venda_itens.map((i) =>
      `<div>${i.quantidade}× ${esc(i.descricao)} <span class="item-meta">(${formatarPreco(i.preco_unitario)})</span></div>`).join("");
    return `
      <tr class="${v.cancelada ? "venda-cancelada" : ""}">
        <td>${formatarData(v.data)}</td>
        <td class="col-itens">${itensHtml}${v.observacao ? `<div class="item-meta">${esc(v.observacao)}</div>` : ""}</td>
        <td>${esc(v.cliente || "") || '<span class="sem-valor">—</span>'}</td>
        <td>${esc([v.canal, v.forma_pagamento].filter(Boolean).join(" · "))}</td>
        <td class="num"><strong>${formatarPreco(t.total)}</strong></td>
        <td class="num">${formatarPreco(t.lucro)}${t.semCusto ? ' <span class="item-meta" title="Algum item sem custo cadastrado">*</span>' : ""}</td>
        <td class="num">${v.cancelada
          ? '<span class="selo-admin alerta">Cancelada</span>'
          : podeEditar() ? `<button type="button" class="botao botao-perigo botao-pequeno" data-cancelar-venda="${v.id}">Cancelar</button>` : ""}</td>
      </tr>`;
  }).join("") + "</tbody>";
}

async function aoCancelar(botao) {
  if (!confirmarComSegundoClique(botao, "Confirmar?")) return;
  botao.disabled = true;
  try {
    await cancelarVenda(Number(botao.dataset.cancelarVenda));
  } catch (erro) {
    toast(erro.message, "erro");
    botao.disabled = false;
    return;
  }
  toast("Venda cancelada e itens devolvidos ao estoque.");
  await carregar();
  await carregarVendas();
}

function baixarVendas() {
  const linhas = [];
  vendas.forEach((v) => v.venda_itens.forEach((i) => {
    const total = i.quantidade * Number(i.preco_unitario);
    const custo = i.custo_unitario === null ? null : i.quantidade * Number(i.custo_unitario);
    linhas.push([
      formatarData(v.data), v.id, i.descricao, i.quantidade, numCSV(i.preco_unitario), numCSV(total),
      numCSV(i.custo_unitario), numCSV(custo), numCSV(custo === null ? null : total - custo),
      v.canal || "", v.forma_pagamento || "", v.cliente || "", v.observacao || "", v.cancelada ? "Cancelada" : "OK",
    ]);
  }));
  const [de, ate] = intervaloVendas();
  baixarCSV(`zelie-vendas-${de}-a-${ate}.csv`.replace("2000-01-01-a-2999-12-31", "tudo"),
    ["Data", "Venda nº", "Produto", "Qtd", "Preço unit.", "Total", "Custo unit.", "Custo total", "Lucro",
     "Canal", "Pagamento", "Cliente", "Observação", "Situação"],
    linhas);
}

export function configurarVendas() {
  document.getElementById("periodo-vendas").addEventListener("change", (e) => {
    document.getElementById("datas-personalizadas").hidden = e.target.value !== "personalizado";
    carregarVendas();
  });
  document.getElementById("vendas-de").addEventListener("change", carregarVendas);
  document.getElementById("vendas-ate").addEventListener("change", carregarVendas);

  document.getElementById("tabela-vendas").addEventListener("click", async (e) => {
    const botao = e.target.closest("[data-cancelar-venda]");
    if (botao) await aoCancelar(botao);
  });

  document.getElementById("baixar-vendas").addEventListener("click", baixarVendas);
}
