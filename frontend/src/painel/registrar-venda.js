// Tela "Registrar venda": à esquerda, busca e lista de produtos com um botão por
// opção (tamanho/cor); à direita, os itens (−/+ limitado ao estoque, preço
// editável), total, lucro estimado, canal, pagamento, data, cliente e observação.
// O banco baixa o estoque (registrar_venda, tudo-ou-nada).

import { registrarVenda } from "../api/vendas.js";
import { esc, formatarPreco, dataLocal } from "../comum/formato.js";
import { ordenarVariacoes, rotuloVariacao, precoDe } from "../comum/produto.js";
import { toast } from "../comum/toast.js";
import { dados, carregar, podeEditar } from "./estado.js";
import { custoDe, fotoDoProduto, faixaPreco } from "./calculos.js";
import { lerNumero, miniatura } from "./ui.js";
import { carregarVendas, abaVendasVisivel } from "./vendas.js";

const janelaVenda = document.getElementById("janela-venda");
const listaCatalogo = document.getElementById("rv-lista");
const chipsCategorias = document.getElementById("rv-categorias");
const campoBusca = document.getElementById("rv-busca");
const itensVenda = document.getElementById("itens-venda");

const MAX_NA_LISTA = 60;          // sem busca, mostra só os primeiros (a busca acha o resto)
let categoria = null;             // id da categoria escolhida (null = todas)
let itens = [];                   // { chave, p, v, qtd, preco }

// Sem acento e minúsculo: "colonia" acha "Colônia".
const normalizar = (s) => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

// Opções vendáveis de um produto. Produto sem opções = uma "Unidade" sem controle de estoque.
function opcoesDe(p) {
  const vs = ordenarVariacoes(p.variacoes);
  if (!vs.length) return [{ v: null, rotulo: "Unidade", estoque: Infinity }];
  return vs.map((v) => ({ v, rotulo: rotuloVariacao(v) || "Unidade", estoque: v.estoque || 0 }));
}
const chaveDe = (p, v) => `${p.id}:${v ? v.id : 0}`;

// ---------- Esquerda: catálogo ----------

function renderizarCategorias() {
  const usadas = dados.categorias.filter((c) => dados.produtos.some((p) => p.categoria_id === c.id));
  const pilula = (id, nome) =>
    `<button type="button" class="chip ${categoria === id ? "ativo" : ""}" aria-pressed="${categoria === id}" data-categoria="${id ?? ""}">${esc(nome)}</button>`;
  chipsCategorias.innerHTML = pilula(null, "Todos") + usadas.map((c) => pilula(c.id, c.nome)).join("");
}

function renderizarCatalogo() {
  const termos = normalizar(campoBusca.value.trim()).split(/\s+/).filter(Boolean);
  let lista = dados.produtos.filter((p) => {
    if (categoria !== null && p.categoria_id !== categoria) return false;
    const nome = normalizar(p.nome);
    return termos.every((t) => nome.includes(t));
  });
  // os que têm estoque primeiro, depois por nome
  const temEstoque = (p) => opcoesDe(p).some((o) => o.estoque > 0);
  lista.sort((a, b) => (temEstoque(b) - temEstoque(a)) || a.nome.localeCompare(b.nome, "pt-BR"));
  const total = lista.length;
  lista = lista.slice(0, MAX_NA_LISTA);

  if (!total) {
    listaCatalogo.innerHTML = '<p class="vazio">Nenhum produto com esse nome.</p>';
    return;
  }
  listaCatalogo.innerHTML = lista.map((p) => {
    const botoes = opcoesDe(p).map((o) => {
      const naVenda = itens.find((i) => i.chave === chaveDe(p, o.v));
      const esgotada = o.estoque <= 0;
      const qtd = o.estoque === Infinity ? "" : ` · ${o.estoque}`;
      return `<button type="button" class="rv-opcao ${naVenda ? "marcada" : ""}" data-produto="${p.id}" data-variacao="${o.v ? o.v.id : ""}"
        ${esgotada ? "disabled" : ""} aria-label="Colocar ${esc(p.nome)} ${esc(o.rotulo)} na venda">
        ${naVenda ? `${naVenda.qtd}× ` : "+ "}${esc(o.rotulo)}<span>${qtd}</span></button>`;
    }).join("");
    return `
      <div class="rv-produto ${p.visivel ? "" : "escondido"}">
        <div class="rv-foto">${miniatura(fotoDoProduto(p), p.nome)}</div>
        <div class="rv-produto-info">
          <div class="rv-produto-linha"><span>${esc(p.nome)}${p.visivel ? "" : ' <span class="selo-admin oculto">Escondido</span>'}</span><span class="rv-preco">${faixaPreco(p)}</span></div>
          <div class="rv-opcoes">${botoes}</div>
        </div>
      </div>`;
  }).join("") + (total > lista.length ? `<p class="campo-ajuda">Mostrando ${lista.length} de ${total}. Digite o nome para achar os outros.</p>` : "");
}

// ---------- Direita: itens ----------

function adicionar(p, v) {
  const chave = chaveDe(p, v);
  const item = itens.find((i) => i.chave === chave);
  const estoque = v ? v.estoque : Infinity;
  if (item) {
    if (item.qtd >= estoque) { toast(`Só há ${estoque} em estoque.`, "erro"); return; }
    item.qtd += 1;
  } else {
    itens.push({ chave, p, v, qtd: 1, preco: precoDe(p, v) });
  }
  renderizarItens();
  renderizarCatalogo();
}

function renderizarItens() {
  if (!itens.length) {
    itensVenda.innerHTML = '<div class="rv-vazio">Escolha os produtos ao lado</div>';
  } else {
    itensVenda.innerHTML = itens.map((i, n) => {
      const rotulo = i.v ? rotuloVariacao(i.v) : "";
      const estoque = i.v ? i.v.estoque : Infinity;
      const sobram = estoque === Infinity ? "" : `sobram ${estoque - i.qtd} em estoque`;
      return `
        <div class="rv-item" data-item="${n}">
          <div class="rv-item-linha">
            <span>${esc(i.p.nome)}${rotulo ? ` <span class="item-meta">· ${esc(rotulo)}</span>` : ""}</span>
            <button type="button" class="rv-tirar" data-acao="tirar" aria-label="Tirar da venda">×</button>
          </div>
          <div class="rv-item-linha rv-item-contas">
            <div class="rv-qtd">
              <button type="button" data-acao="menos" aria-label="Menos um">−</button>
              <span>${i.qtd}</span>
              <button type="button" data-acao="mais" aria-label="Mais um" ${i.qtd >= estoque ? "disabled" : ""}>+</button>
            </div>
            <span class="item-meta">×</span>
            <input class="rv-preco-un" inputmode="decimal" aria-label="Preço unitário" value="${i.preco.toFixed(2).replace(".", ",")}">
            <strong class="rv-sub" data-sub>${formatarPreco(i.qtd * i.preco)}</strong>
          </div>
          ${sobram ? `<span class="rv-sobram">${sobram}</span>` : ""}
        </div>`;
    }).join("");
  }
  atualizarTotal();
}

function atualizarTotal() {
  let total = 0, lucro = 0, lucroConhecido = itens.length > 0;
  for (const i of itens) {
    total += i.qtd * i.preco;
    const custo = custoDe(i.p, i.v);
    if (custo === null || custo === undefined) lucroConhecido = false;
    else lucro += i.qtd * (i.preco - custo);
  }
  document.getElementById("venda-total").textContent = formatarPreco(total);
  document.getElementById("venda-lucro").textContent = !itens.length ? ""
    : lucroConhecido ? `Lucro estimado: ${formatarPreco(lucro)}` : "Lucro estimado: falta o custo de algum item";
}

// ---------- Abrir e registrar ----------

function escolherPilula(grupo, valor) {
  const caixa = document.querySelector(`[data-grupo="${grupo}"]`);
  caixa.querySelectorAll(".chip").forEach((b) => {
    const marcado = b.textContent.trim() === valor;
    b.classList.toggle("ativo", marcado);
    b.setAttribute("aria-checked", String(marcado));
  });
  document.getElementById(grupo).value = valor;
}

function abrir() {
  if (!podeEditar()) return;
  document.getElementById("form-venda").reset();
  escolherPilula("v-canal", "WhatsApp");
  escolherPilula("v-pagamento", "Pix");
  document.getElementById("v-data").value = dataLocal();
  document.getElementById("venda-erro").textContent = "";
  itens = [];
  categoria = null;
  campoBusca.value = "";
  renderizarCategorias();
  renderizarCatalogo();
  renderizarItens();
  janelaVenda.showModal();
  campoBusca.focus();
}

async function aoRegistrar(e) {
  e.preventDefault();
  const erro = document.getElementById("venda-erro");
  erro.textContent = "";
  if (!itens.length) { erro.textContent = "Escolha pelo menos um produto."; return; }
  const ruim = itens.find((i) => !(i.preco >= 0));
  if (ruim) { erro.textContent = `Preço inválido em "${ruim.p.nome}".`; return; }

  const botao = document.getElementById("botao-confirmar-venda");
  botao.disabled = true;
  botao.textContent = "Registrando…";
  try {
    await registrarVenda({
      itens: itens.map((i) => ({ produto_id: i.p.id, variacao_id: i.v ? i.v.id : null, quantidade: i.qtd, preco_unitario: i.preco })),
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
  toast("Venda registrada e estoque atualizado.");
  await carregar();
  if (abaVendasVisivel()) await carregarVendas();
}

export function configurarRegistrarVenda() {
  document.getElementById("botao-registrar-venda").addEventListener("click", abrir);
  campoBusca.addEventListener("input", renderizarCatalogo);
  // Enter na busca não registra a venda
  campoBusca.addEventListener("keydown", (e) => { if (e.key === "Enter") e.preventDefault(); });

  chipsCategorias.addEventListener("click", (e) => {
    const b = e.target.closest("[data-categoria]");
    if (!b) return;
    categoria = b.dataset.categoria ? Number(b.dataset.categoria) : null;
    renderizarCategorias();
    renderizarCatalogo();
  });

  listaCatalogo.addEventListener("click", (e) => {
    const b = e.target.closest(".rv-opcao");
    if (!b || b.disabled) return;
    const p = dados.produtos.find((x) => x.id === Number(b.dataset.produto));
    const v = b.dataset.variacao ? p.variacoes.find((x) => x.id === Number(b.dataset.variacao)) : null;
    adicionar(p, v);
  });

  itensVenda.addEventListener("click", (e) => {
    const b = e.target.closest("[data-acao]");
    if (!b) return;
    const i = itens[Number(b.closest("[data-item]").dataset.item)];
    if (b.dataset.acao === "mais") { adicionar(i.p, i.v); return; }
    if (b.dataset.acao === "menos" && i.qtd > 1) i.qtd -= 1;
    else itens.splice(itens.indexOf(i), 1);
    renderizarItens();
    renderizarCatalogo();
  });
  // preço editável: atualiza o subtotal e o total enquanto digita
  itensVenda.addEventListener("input", (e) => {
    if (!e.target.matches(".rv-preco-un")) return;
    const linha = e.target.closest("[data-item]");
    const i = itens[Number(linha.dataset.item)];
    const valor = lerNumero(e.target);
    i.preco = valor === null ? NaN : valor;
    linha.querySelector("[data-sub]").textContent = formatarPreco(i.preco >= 0 ? i.qtd * i.preco : 0);
    atualizarTotal();
  });

  document.querySelectorAll("#form-venda [data-grupo]").forEach((caixa) => {
    caixa.addEventListener("click", (e) => {
      const b = e.target.closest(".chip");
      if (b) escolherPilula(caixa.dataset.grupo, b.textContent.trim());
    });
  });

  janelaVenda.addEventListener("click", (e) => {
    if (e.target.closest("[data-fechar]")) janelaVenda.close();
  });
  document.getElementById("form-venda").addEventListener("submit", aoRegistrar);
}
