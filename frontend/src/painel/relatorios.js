// Aba Relatórios: tudo calculado no navegador a partir das vendas (não canceladas).
// Período em pílulas; 4 números comparados com o período anterior; faturamento por
// dia (ou por mês, em períodos longos); Onde vendeu / Por categoria / Pagamento;
// Mais vendidos; Parados no estoque (com estoque e sem venda há mais de 60 dias).

import { listarVendas } from "../api/vendas.js";
import { esc, formatarPreco, dataLocal } from "../comum/formato.js";
import { rotuloVariacao } from "../comum/produto.js";
import { toast } from "../comum/toast.js";
import { dados } from "./estado.js";

const aba = document.getElementById("aba-relatorios");
const conteudo = document.getElementById("conteudo-relatorio");
const DIAS_PARADO = 60;
const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

let periodo = "mes";
let todasVendas = null;   // todas as vendas (carregadas uma vez; recarrega quando os dados mudam)
let textoSubtitulo = "";

export const abaRelatoriosVisivel = () => !aba.hidden;
export const subtituloRelatorio = () => textoSubtitulo;

// ---------- Datas ----------

const dia = (ano, mes, d) => new Date(ano, mes, d);
const somarDias = (data, n) => { const d = new Date(data); d.setDate(d.getDate() + n); return d; };
const deIso = (iso) => { const [a, m, d] = iso.split("-").map(Number); return new Date(a, m - 1, d); };
const diasEntre = (a, b) => Math.round((b - a) / 86400000);

// Devolve { de, ate, anteriorDe, anteriorAte, nome, nomeAnterior } (Date, inclusive)
function intervalos() {
  const hoje = dia(new Date().getFullYear(), new Date().getMonth(), new Date().getDate());
  const a = hoje.getFullYear(), m = hoje.getMonth();
  switch (periodo) {
    case "7": {
      const de = somarDias(hoje, -6);
      return { de, ate: hoje, anteriorDe: somarDias(de, -7), anteriorAte: somarDias(de, -1), nome: "Últimos 7 dias", nomeAnterior: "os 7 dias anteriores" };
    }
    case "mes-passado":
      return { de: dia(a, m - 1, 1), ate: dia(a, m, 0), anteriorDe: dia(a, m - 2, 1), anteriorAte: dia(a, m - 1, 0),
        nome: nomeMes(dia(a, m - 1, 1)), nomeAnterior: MESES[dia(a, m - 2, 1).getMonth()] };
    case "3meses": {
      const de = dia(a, m - 2, 1);
      return { de, ate: hoje, anteriorDe: dia(a, m - 5, 1), anteriorAte: somarDias(de, -1), nome: "Últimos 3 meses", nomeAnterior: "os 3 meses anteriores" };
    }
    case "ano":
      return { de: dia(a, 0, 1), ate: hoje, anteriorDe: dia(a - 1, 0, 1), anteriorAte: dia(a - 1, m, hoje.getDate()),
        nome: `${a} até hoje`, nomeAnterior: `o mesmo período de ${a - 1}` };
    case "datas": {
      const de = document.getElementById("rel-de").value ? deIso(document.getElementById("rel-de").value) : dia(a, m, 1);
      const ate = document.getElementById("rel-ate").value ? deIso(document.getElementById("rel-ate").value) : hoje;
      const n = diasEntre(de, ate) + 1;
      return { de, ate, anteriorDe: somarDias(de, -n), anteriorAte: somarDias(de, -1),
        nome: `${de.toLocaleDateString("pt-BR")} a ${ate.toLocaleDateString("pt-BR")}`, nomeAnterior: `os ${n} dias anteriores` };
    }
    default: // este mês, comparado com os mesmos dias do mês passado
      return { de: dia(a, m, 1), ate: hoje, anteriorDe: dia(a, m - 1, 1), anteriorAte: dia(a, m - 1, Math.min(hoje.getDate(), dia(a, m, 0).getDate())),
        nome: nomeMes(hoje), nomeAnterior: `o mesmo período de ${MESES[dia(a, m - 1, 1).getMonth()]}` };
  }
}
function nomeMes(d) {
  const nome = MESES[d.getMonth()];
  return `${nome[0].toUpperCase()}${nome.slice(1)} de ${d.getFullYear()}`;
}

// ---------- Contas ----------

const EMBRULHO = "Embrulho para presente";   // nome do item que o banco cria na venda (16_embrulho_e_cupons.sql)
const valida = (v) => !v.cancelada;
const naFaixa = (v, de, ate) => { const d = deIso(v.data); return d >= de && d <= ate; };

function somar(vendas) {
  let faturamento = 0, lucro = 0, comCusto = 0;
  for (const v of vendas) for (const i of v.venda_itens) {
    const bruto = i.quantidade * Number(i.preco_unitario);
    faturamento += bruto;
    if (i.custo_unitario !== null) { comCusto += bruto; lucro += bruto - i.quantidade * Number(i.custo_unitario); }
  }
  return {
    faturamento, lucro,
    margem: comCusto > 0 ? (lucro / comCusto) * 100 : null,
    ticket: vendas.length ? faturamento / vendas.length : null,
    vendas: vendas.length,
  };
}

const totalDaVenda = (v) => v.venda_itens.reduce((s, i) => s + i.quantidade * Number(i.preco_unitario), 0);
const reais = (v) => formatarPreco(v).replace(/,00$/, "");

// "▲ 12% a mais que novembro"
function comparar(atual, anterior, tipo, nomeAnterior) {
  if (atual === null || anterior === null) return "";
  if (tipo === "pontos") {
    const d = Math.round(atual - anterior);
    if (d === 0) return `igual a ${nomeAnterior}`;
    return `${d > 0 ? "▲" : "▼"} ${Math.abs(d)} ponto${Math.abs(d) === 1 ? "" : "s"} ${d > 0 ? "acima de" : "abaixo de"} ${nomeAnterior}`;
  }
  if (tipo === "reais") {
    const d = atual - anterior;
    if (Math.abs(d) < 0.5) return `igual a ${nomeAnterior}`;
    return `${d > 0 ? "▲" : "▼"} ${reais(Math.abs(d))} a ${d > 0 ? "mais" : "menos"} que ${nomeAnterior}`;
  }
  if (anterior === 0) return atual > 0 ? `▲ ${nomeAnterior} não teve vendas` : "";
  const pct = Math.round(((atual - anterior) / Math.abs(anterior)) * 100);
  if (pct === 0) return `igual a ${nomeAnterior}`;
  return `${pct > 0 ? "▲" : "▼"} ${Math.abs(pct)}% a ${pct > 0 ? "mais" : "menos"} que ${nomeAnterior}`;
}

// ---------- Desenho ----------

function htmlNumeros(atual, anterior, nomeAnterior) {
  const cards = [
    ["Faturamento", reais(atual.faturamento), comparar(atual.faturamento, anterior.faturamento, "pct", nomeAnterior)],
    ["Lucro", reais(atual.lucro), comparar(atual.lucro, anterior.lucro, "pct", nomeAnterior)],
    ["Margem", atual.margem === null ? "—" : `${Math.round(atual.margem)}%`, comparar(atual.margem, anterior.margem, "pontos", nomeAnterior)],
    ["Ticket médio", atual.ticket === null ? "—" : reais(atual.ticket), comparar(atual.ticket, anterior.ticket, "reais", nomeAnterior)],
  ];
  return `<div class="rel-numeros">${cards.map(([nome, valor, comp]) => `
    <div class="rel-numero"><span class="rotulo-pequeno">${nome}</span><strong>${valor}</strong><span class="rel-comp">${esc(comp) || "&nbsp;"}</span></div>`).join("")}
  </div>`;
}

// Barras: um por dia (até 92 dias) ou por mês.
function htmlBarras(vendas, de, ate) {
  const porMes = diasEntre(de, ate) > 92;
  const hoje = new Date();
  const baldes = [];
  if (porMes) {
    for (let d = dia(de.getFullYear(), de.getMonth(), 1); d <= ate; d = dia(d.getFullYear(), d.getMonth() + 1, 1)) {
      baldes.push({ chave: `${d.getFullYear()}-${d.getMonth()}`, rotulo: `${MESES[d.getMonth()]} de ${d.getFullYear()}`, curto: MESES[d.getMonth()].slice(0, 3), valor: 0, futuro: false });
    }
  } else {
    for (let d = new Date(de); d <= ate; d = somarDias(d, 1)) {
      baldes.push({ chave: dataLocal(d), rotulo: d.toLocaleDateString("pt-BR", { day: "numeric", month: "long" }), curto: String(d.getDate()), valor: 0, futuro: d > hoje });
    }
  }
  const indice = new Map(baldes.map((b, n) => [b.chave, n]));
  for (const v of vendas) {
    const d = deIso(v.data);
    const n = indice.get(porMes ? `${d.getFullYear()}-${d.getMonth()}` : v.data);
    if (n !== undefined) baldes[n].valor += totalDaVenda(v);
  }
  const maximo = Math.max(...baldes.map((b) => b.valor), 0);
  const escala = maximo > 0 ? arredondarEscala(maximo) : 100;
  const marcas = baldes.length <= 12 ? baldes.map((b) => b.curto)
    : [0, 0.25, 0.5, 0.75, 1].map((f) => baldes[Math.round(f * (baldes.length - 1))].curto);

  const barras = baldes.map((b) => {
    const dica = `${b.rotulo} · ${b.futuro ? "ainda não chegou" : b.valor ? formatarPreco(b.valor) : "nenhuma venda"}`;
    const altura = b.valor > 0 ? Math.max(1, (b.valor / escala) * 100) : 0;
    return `<div class="rel-barra-area ${b.futuro ? "futuro" : ""}" data-dica="${esc(dica)}" title="${esc(dica)}">
      <div class="rel-barra" style="height:${altura}%"></div></div>`;
  }).join("");

  return `<section class="rel-bloco">
    <div class="rel-bloco-topo">
      <div><h2>Faturamento por ${porMes ? "mês" : "dia"}</h2><span class="subtitulo">Passe o mouse numa barra para ver o ${porMes ? "mês" : "dia"}</span></div>
      <span class="rel-dica" id="rel-dica" aria-live="polite"></span>
    </div>
    <div class="rel-grafico" role="img" aria-label="Faturamento por ${porMes ? "mês" : "dia"}; máximo ${formatarPreco(maximo)}">
      <div class="rel-eixo"><span>${reais(escala)}</span><span>${reais(escala / 2)}</span><span>R$ 0</span></div>
      <div class="rel-plot"><div class="rel-guia"></div><div class="rel-barras">${barras}</div></div>
      <span></span>
      <div class="rel-marcas">${marcas.map((m) => `<span>${esc(m)}</span>`).join("")}</div>
    </div>
  </section>`;
}
function arredondarEscala(v) {
  const passo = 10 ** Math.floor(Math.log10(v));
  return Math.ceil(v / passo) * passo;
}

// Lista de barras horizontais (top 5 + "Outros")
function htmlRanking(titulo, sub, mapa, formatar) {
  let linhas = [...mapa.entries()].sort((a, b) => b[1] - a[1]);
  if (linhas.length > 6) {
    const resto = linhas.slice(5).reduce((s, l) => s + l[1], 0);
    linhas = [...linhas.slice(0, 5), ["Outros", resto]];
  }
  const total = linhas.reduce((s, l) => s + l[1], 0);
  const maior = Math.max(...linhas.map((l) => l[1]), 0);
  const itens = linhas.length ? linhas.map(([nome, v]) => `
    <div class="rel-rank-item">
      <div class="rel-rank-linha"><span>${esc(nome)}</span><span>${formatar(v)} <small>${total ? Math.round((v / total) * 100) : 0}%</small></span></div>
      <div class="rel-rank-fundo"><div class="rel-rank-barra" style="width:${maior ? Math.round((v / maior) * 100) : 0}%"></div></div>
    </div>`).join("") : '<p class="vazio">Nenhuma venda no período.</p>';
  return `<section class="rel-bloco"><div><h2>${titulo}</h2><span class="subtitulo">${sub}</span></div><div class="rel-rank">${itens}</div></section>`;
}

function htmlMaisVendidos(vendas) {
  const porProduto = new Map();
  for (const v of vendas) for (const i of v.venda_itens) {
    if (!i.produto_id && i.descricao === EMBRULHO) continue;   // serviço, não produto
    const chave = i.produto_id ?? `d:${i.descricao}`;
    const atual = porProduto.get(chave) || { nome: dados.produtos.find((p) => p.id === i.produto_id)?.nome || i.descricao, qtd: 0, valor: 0 };
    atual.qtd += i.quantidade;
    atual.valor += i.quantidade * Number(i.preco_unitario);
    porProduto.set(chave, atual);
  }
  const top = [...porProduto.values()].sort((a, b) => b.qtd - a.qtd || b.valor - a.valor).slice(0, 8);
  const linhas = top.length ? top.map((t, n) => `<tr><td class="rel-pos">${n + 1}</td><td>${esc(t.nome)}</td><td class="num">${t.qtd} un.</td><td class="num rel-cinza">${formatarPreco(t.valor)}</td></tr>`).join("")
    : '<tr><td class="vazio">Nenhuma venda no período.</td></tr>';
  return `<section class="rel-bloco"><div><h2>Mais vendidos</h2><span class="subtitulo">Por quantidade no período</span></div>
    <table class="rel-tabela"><tbody>${linhas}</tbody></table></section>`;
}

// Opções com estoque cuja última venda foi há mais de 60 dias (ou nunca venderam).
function htmlParados(todas) {
  const ultima = new Map();   // "v:<id>" ou "p:<id>" -> data ISO da última venda
  for (const v of todas.filter(valida)) for (const i of v.venda_itens) {
    for (const chave of [i.variacao_id ? `v:${i.variacao_id}` : null, i.produto_id ? `p:${i.produto_id}` : null]) {
      if (chave && (!ultima.has(chave) || ultima.get(chave) < v.data)) ultima.set(chave, v.data);
    }
  }
  const limite = dataLocal(somarDias(new Date(), -DIAS_PARADO));
  const parados = [];
  for (const p of dados.produtos) for (const v of p.variacoes || []) {
    if (!(v.estoque > 0)) continue;
    const data = ultima.get(`v:${v.id}`);
    if (data && data >= limite) continue;
    const rotulo = rotuloVariacao(v);
    parados.push({ nome: `${p.nome}${rotulo ? ` (${rotulo})` : ""}`, estoque: v.estoque, data });
  }
  // os que mais têm peça parada primeiro; depois os mais antigos
  parados.sort((a, b) => b.estoque - a.estoque || (a.data || "").localeCompare(b.data || ""));
  const mostra = parados.slice(0, 10);
  const quando = (iso) => {
    if (!iso) return "nunca vendeu";
    const d = deIso(iso);
    return `última venda: ${MESES[d.getMonth()]}${d.getFullYear() !== new Date().getFullYear() ? ` de ${d.getFullYear()}` : ""}`;
  };
  const linhas = mostra.length ? mostra.map((t) => `<tr><td>${esc(t.nome)}</td><td class="num">${t.estoque} em estoque</td><td class="num rel-cinza">${quando(t.data)}</td></tr>`).join("")
    : '<tr><td class="vazio">Nada parado: tudo que tem estoque vendeu nos últimos 60 dias.</td></tr>';
  const mais = parados.length > mostra.length ? `<p class="campo-ajuda">E mais ${parados.length - mostra.length} opções paradas (veja na aba Estoque).</p>` : "";
  return `<section class="rel-bloco"><div><h2>Parados no estoque</h2><span class="subtitulo">Com estoque e sem nenhuma venda há mais de ${DIAS_PARADO} dias</span></div>
    <table class="rel-tabela"><tbody>${linhas}</tbody></table>${mais}</section>`;
}

function renderizar() {
  const r = intervalos();
  const validas = todasVendas.filter(valida);
  const atuais = validas.filter((v) => naFaixa(v, r.de, r.ate));
  const anteriores = validas.filter((v) => naFaixa(v, r.anteriorDe, r.anteriorAte));

  textoSubtitulo = `${r.nome} · comparado com ${r.nomeAnterior}`;
  if (abaRelatoriosVisivel()) document.getElementById("subtitulo-aba").textContent = textoSubtitulo;

  const canais = new Map(), categorias = new Map(), pagamentos = new Map();
  for (const v of atuais) {
    const total = totalDaVenda(v);
    canais.set(v.canal || "Sem canal", (canais.get(v.canal || "Sem canal") || 0) + total);
    const forma = (v.forma_pagamento || "Outro").replace(/^Cartão \d+x$/, "Cartão de crédito");
    pagamentos.set(forma, (pagamentos.get(forma) || 0) + 1);
    for (const i of v.venda_itens) {
      const p = dados.produtos.find((x) => x.id === i.produto_id);
      const cat = dados.categorias.find((c) => c.id === p?.categoria_id)?.nome || (i.descricao === EMBRULHO ? "Embrulhos" : "Produto excluído");
      categorias.set(cat, (categorias.get(cat) || 0) + i.quantidade * Number(i.preco_unitario));
    }
  }
  const qtdVendas = (n) => `${n} venda${n === 1 ? "" : "s"}`;

  conteudo.innerHTML = `
    ${htmlNumeros(somar(atuais), somar(anteriores), r.nomeAnterior)}
    ${htmlBarras(atuais, r.de, r.ate)}
    <div class="rel-tres">
      ${htmlRanking("Onde vendeu", "Faturamento por canal", canais, reais)}
      ${htmlRanking("Por categoria", "Faturamento por tipo de produto", categorias, reais)}
      ${htmlRanking("Pagamento", "Quantas vendas em cada forma", pagamentos, qtdVendas)}
    </div>
    <div class="rel-duas">
      ${htmlMaisVendidos(atuais)}
      ${htmlParados(todasVendas)}
    </div>`;
}

export async function carregarRelatorios() {
  try {
    todasVendas = await listarVendas("2000-01-01", "2999-12-31");
  } catch (erro) {
    console.error(erro);
    toast("Erro ao carregar as vendas para os relatórios.", "erro");
    return;
  }
  renderizar();
}

export function configurarRelatorios() {
  document.getElementById("periodo-relatorio").addEventListener("click", (e) => {
    const b = e.target.closest("[data-periodo]");
    if (!b) return;
    periodo = b.dataset.periodo;
    document.querySelectorAll("#periodo-relatorio [data-periodo]").forEach((x) => {
      x.classList.toggle("ativo", x === b);
      x.setAttribute("aria-checked", String(x === b));
    });
    document.getElementById("rel-datas").hidden = periodo !== "datas";
    if (todasVendas) renderizar();
  });
  ["rel-de", "rel-ate"].forEach((id) => document.getElementById(id).addEventListener("change", () => { if (todasVendas) renderizar(); }));

  // passar o mouse (ou o dedo) numa barra mostra o dia e o valor
  const mostrarDica = (e) => {
    const area = e.target.closest?.(".rel-barra-area");
    const dica = document.getElementById("rel-dica");
    if (!dica) return;
    conteudo.querySelectorAll(".rel-barra-area.ativa").forEach((x) => x.classList.remove("ativa"));
    if (area) { area.classList.add("ativa"); dica.textContent = area.dataset.dica; } else dica.textContent = "";
  };
  conteudo.addEventListener("pointerover", mostrarDica);
  conteudo.addEventListener("pointerleave", () => mostrarDica({ target: conteudo }));
}
