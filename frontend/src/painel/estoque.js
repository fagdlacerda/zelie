// Aba Estoque: planilha com uma linha por opção (custo, venda, lucro, margem), resumo e CSV.

import { esc, formatarPreco, formatarPct, dataLocal } from "../comum/formato.js";
import { ordenarVariacoes, rotuloVariacao, precoDe } from "../comum/produto.js";
import { dados, podeEditar } from "./estado.js";
import { custoDe, calcularLucro, classeMargem, fotoDoProduto } from "./calculos.js";
import { miniatura, baixarCSV, numCSV } from "./ui.js";
import { abrirFormulario } from "./formulario.js";

const planilha = { busca: "", categoria: "", campo: "nome", direcao: 1 };
const tabela = document.getElementById("tabela-planilha");

const COLUNAS = [
  { campo: "foto", titulo: "", ordenavel: false },
  { campo: "nome", titulo: "Produto" },
  { campo: "opcao", titulo: "Opção" },
  { campo: "categoria", titulo: "Categoria" },
  { campo: "estoque", titulo: "Estoque", num: true },
  { campo: "custo", titulo: "Custo", num: true },
  { campo: "preco", titulo: "Venda", num: true },
  { campo: "lucro", titulo: "Lucro/un.", num: true },
  { campo: "margem", titulo: "Margem", num: true },
  { campo: "valorCusto", titulo: "Estoque a custo", num: true },
  { campo: "valorVenda", titulo: "Estoque a venda", num: true },
];

function linhasPlanilha() {
  const linhas = [];
  dados.produtos.forEach((p) => {
    const vs = ordenarVariacoes(p.variacoes);
    const alvos = vs.length ? vs : [null];
    alvos.forEach((v) => {
      const preco = precoDe(p, v);
      const custo = custoDe(p, v);
      const estoque = v ? v.estoque : null;
      const conta = calcularLucro(preco, custo);
      linhas.push({
        p, v,
        foto: (v && v.foto_url) || fotoDoProduto(p),
        nome: p.nome,
        opcao: v ? rotuloVariacao(v) : "",
        categoria: p.categorias?.nome || "",
        estoque,
        custo,
        preco: preco > 0 ? preco : null,
        lucro: conta ? conta.lucro : null,
        margem: conta ? conta.margem : null,
        valorCusto: custo !== null && estoque !== null ? custo * estoque : null,
        valorVenda: estoque !== null && preco > 0 ? preco * estoque : null,
      });
    });
  });
  return linhas;
}

function linhasFiltradas() {
  const busca = planilha.busca.trim().toLowerCase();
  const linhas = linhasPlanilha().filter((l) =>
    (!busca || `${l.nome} ${l.opcao}`.toLowerCase().includes(busca)) &&
    (!planilha.categoria || String(l.p.categoria_id) === planilha.categoria)
  );
  const { campo, direcao } = planilha;
  linhas.sort((a, b) => {
    const va = a[campo], vb = b[campo];
    if ((va === null || va === "") && (vb === null || vb === "")) return 0;
    if (va === null || va === "") return 1;   // vazios sempre no fim
    if (vb === null || vb === "") return -1;
    if (typeof va === "string") return va.localeCompare(vb, "pt-BR", { numeric: true }) * direcao ||
      a.opcao.localeCompare(b.opcao, "pt-BR", { numeric: true });
    return (va - vb) * direcao;
  });
  return linhas;
}

function renderizarResumo(linhas) {
  let pecas = 0, investido = 0, venda = 0, lucroPotencial = 0, semCusto = 0, zeradas = 0;
  linhas.forEach((l) => {
    if (l.estoque !== null) {
      pecas += l.estoque;
      if (l.estoque === 0) zeradas++;
      if (l.valorVenda !== null) venda += l.valorVenda;
    }
    if (l.custo === null) semCusto++;
    if (l.valorCusto !== null) {
      investido += l.valorCusto;
      if (l.lucro !== null) lucroPotencial += l.lucro * l.estoque;
    }
  });

  document.getElementById("resumo-planilha").innerHTML = `
    <div class="resumo-item"><span>Peças em estoque</span><strong>${pecas}</strong></div>
    <div class="resumo-item"><span>Investido no estoque</span><strong>${formatarPreco(investido)}</strong></div>
    <div class="resumo-item"><span>Estoque a preço de venda</span><strong>${formatarPreco(venda)}</strong></div>
    <div class="resumo-item"><span>Lucro se vender tudo</span><strong>${formatarPreco(lucroPotencial)}</strong></div>
    <div class="resumo-item"><span>Opções esgotadas</span><strong>${zeradas}</strong></div>
    ${semCusto ? `<p class="campo-ajuda resumo-aviso">${semCusto} linha${semCusto === 1 ? "" : "s"} sem preço de custo: fora das contas de investimento e lucro.</p>` : ""}`;
}

export function renderizarEstoque() {
  const select = document.getElementById("categoria-planilha");
  const atual = planilha.categoria;
  select.innerHTML = '<option value="">Todas as categorias</option>' +
    dados.categorias.map((c) => `<option value="${c.id}">${esc(c.nome)}</option>`).join("");
  select.value = atual;

  const linhas = linhasFiltradas();
  renderizarResumo(linhas);

  const cabecalho = COLUNAS.map((c) => {
    if (c.ordenavel === false) return `<th class="col-foto"></th>`;
    const ativa = planilha.campo === c.campo;
    const seta = ativa ? (planilha.direcao === 1 ? " ▲" : " ▼") : "";
    return `<th class="${c.num ? "num" : ""}" data-ordenar="${c.campo}" tabindex="0"
      aria-sort="${ativa ? (planilha.direcao === 1 ? "ascending" : "descending") : "none"}">${c.titulo}${seta}</th>`;
  }).join("");

  if (linhas.length === 0) {
    tabela.innerHTML = `<thead><tr>${cabecalho}</tr></thead>
      <tbody><tr><td colspan="${COLUNAS.length}" class="vazio">Nenhum produto encontrado.</td></tr></tbody>`;
    return;
  }

  const vazio = '<span class="sem-valor">—</span>';
  const editavel = podeEditar();
  const corpo = linhas.map((l) => `
    <tr ${editavel ? `data-editar-linha="${l.p.id}" tabindex="0"` : ""} class="${l.p.visivel ? "" : "linha-oculta"}">
      <td class="col-foto"><div class="miniatura-tabela">${miniatura(l.foto, l.nome)}</div></td>
      <td class="col-nome">${esc(l.nome)}${l.p.visivel ? "" : ' <span class="selo-admin oculto">Escondido</span>'}</td>
      <td>${esc(l.opcao) || vazio}</td>
      <td>${esc(l.categoria) || vazio}</td>
      <td class="num">${l.estoque === null ? vazio : `<strong class="${l.estoque === 0 ? "zerado" : ""}">${l.estoque}</strong>`}</td>
      <td class="num">${l.custo !== null ? formatarPreco(l.custo) : vazio}</td>
      <td class="num">${l.preco !== null ? formatarPreco(l.preco) : vazio}</td>
      <td class="num ${l.lucro !== null && l.lucro < 0 ? "margem-baixa" : ""}">${l.lucro !== null ? formatarPreco(l.lucro) : vazio}</td>
      <td class="num"><span class="etiqueta-margem ${classeMargem(l.margem)}">${l.margem !== null ? formatarPct(l.margem) : "—"}</span></td>
      <td class="num">${l.valorCusto !== null ? formatarPreco(l.valorCusto) : vazio}</td>
      <td class="num">${l.valorVenda !== null ? formatarPreco(l.valorVenda) : vazio}</td>
    </tr>`).join("");

  tabela.innerHTML = `<thead><tr>${cabecalho}</tr></thead><tbody>${corpo}</tbody>`;
}

function baixarPlanilha() {
  const linhas = linhasFiltradas().map((l) => [
    l.nome, l.opcao, l.categoria, l.p.visivel ? "Sim" : "Não", l.estoque ?? "",
    numCSV(l.custo), numCSV(l.preco), numCSV(l.lucro),
    l.margem === null ? "" : l.margem.toFixed(1).replace(".", ","),
    numCSV(l.valorCusto), numCSV(l.valorVenda),
  ]);
  baixarCSV(`zelie-estoque-${dataLocal()}.csv`,
    ["Produto", "Opção", "Categoria", "Na loja", "Estoque", "Custo", "Venda", "Lucro/un.", "Margem %", "Estoque a custo", "Estoque a venda"],
    linhas);
}

export function configurarEstoque() {
  document.getElementById("busca-planilha").addEventListener("input", (e) => {
    planilha.busca = e.target.value;
    renderizarEstoque();
  });

  document.getElementById("categoria-planilha").addEventListener("change", (e) => {
    planilha.categoria = e.target.value;
    renderizarEstoque();
  });

  tabela.addEventListener("click", (e) => {
    const th = e.target.closest("[data-ordenar]");
    if (th) {
      const campo = th.dataset.ordenar;
      if (planilha.campo === campo) planilha.direcao *= -1;
      else { planilha.campo = campo; planilha.direcao = 1; }
      renderizarEstoque();
      return;
    }
    const tr = e.target.closest("[data-editar-linha]");
    if (tr) abrirFormulario(dados.produtos.find((p) => p.id === Number(tr.dataset.editarLinha)));
  });

  tabela.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    const alvo = e.target.closest("[data-ordenar], [data-editar-linha]");
    if (!alvo) return;
    e.preventDefault();
    alvo.click();
  });

  document.getElementById("baixar-csv").addEventListener("click", baixarPlanilha);
}
