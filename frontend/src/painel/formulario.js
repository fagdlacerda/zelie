// Formulário de produto (novo / editar): dados, fotos, opções com estoque, preço e custo.

import { salvarProduto, excluirProduto } from "../api/produtos.js";
import { esc, formatarPreco, formatarPct } from "../comum/formato.js";
import { ordenarVariacoes, fotosDoProduto } from "../comum/produto.js";
import { toast } from "../comum/toast.js";
import { dados, carregar, podeEditar } from "./estado.js";
import { calcularLucro, classeMargem, marcas } from "./calculos.js";
import { lerNumero, confirmarComSegundoClique } from "./ui.js";

const janelaForm = document.getElementById("janela-form");
const listaVariacoes = document.getElementById("lista-variacoes");
const gradeFotos = document.getElementById("fotos-produto");
const campoPreco = document.getElementById("p-preco");
const campoCusto = document.getElementById("p-custo");
const campoRotulo = document.getElementById("p-rotulo-cor");

let editando = null;  // produto sendo editado (null = novo)
let fotosForm = [];   // fotos no formulário: { url } (já enviada) ou { arquivo, previa } (nova)

let abrindo = false;

// Busca os dados de novo antes de abrir: a tela pode estar aberta há horas, e salvar
// com valores antigos desfaria a baixa de estoque de uma venda ou a mudança de outra pessoa.
export async function abrirFormulario(produto, categoriaId = null) {
  if (!podeEditar() || abrindo) return;
  if (produto) {
    abrindo = true;
    const ok = await carregar();
    abrindo = false;
    if (!ok) return;
    produto = dados.produtos.find((p) => p.id === produto.id);
    if (!produto) { toast("Esse produto não existe mais.", "erro"); return; }
  }
  if (dados.categorias.length === 0) {
    toast("Cadastre uma categoria antes (aba Categorias).", "erro");
    return;
  }
  editando = produto;
  fotosForm = fotosDoProduto(produto || {}).map((url) => ({ url }));

  document.getElementById("titulo-form").textContent = produto ? "Editar produto" : "Novo produto";
  document.getElementById("p-visivel").checked = produto ? produto.visivel : true;
  document.getElementById("p-nome").value = produto?.nome || "";
  campoPreco.value = produto && Number(produto.preco) > 0 ? Number(produto.preco).toFixed(2) : "";
  campoCusto.value = produto && dados.custosProduto.has(produto.id) ? dados.custosProduto.get(produto.id).toFixed(2) : "";
  document.getElementById("p-descricao").value = produto?.descricao || "";
  document.getElementById("p-peso").value = produto?.peso_g ?? "";
  document.getElementById("p-marca").value = produto?.marca ?? "";
  document.getElementById("lista-marcas").innerHTML = marcas().map((m) => `<option value="${esc(m)}"></option>`).join("");
  document.getElementById("p-fotos").value = "";
  document.getElementById("form-erro").textContent = "";

  const select = document.getElementById("p-categoria");
  select.innerHTML = '<option value="">Escolha…</option>' +
    dados.categorias.map((c) => `<option value="${c.id}">${esc(c.nome)}</option>`).join("");
  select.value = produto?.categoria_id ?? categoriaId ?? "";

  const rotulo = produto?.rotulo_cor || "";
  if (rotulo && ![...campoRotulo.options].some((o) => o.value === rotulo)) {
    campoRotulo.insertAdjacentHTML("beforeend", `<option value="${esc(rotulo)}">${esc(rotulo)}</option>`);
  }
  campoRotulo.value = rotulo;

  renderizarFotosForm();
  atualizarLucroForm();

  listaVariacoes.innerHTML = "";
  ordenarVariacoes(produto?.variacoes).forEach((v) => adicionarLinha(v));
  atualizarPlaceholdersVariacoes();

  const botaoExcluir = document.getElementById("botao-excluir-produto");
  botaoExcluir.hidden = !produto;
  botaoExcluir.dataset.confirmar = "";
  botaoExcluir.textContent = "Excluir produto";
  botaoExcluir.disabled = false;

  janelaForm.showModal();
  document.getElementById("p-nome").focus();
}

// ---------- Lucro e "valores padrão" das opções ----------

function atualizarLucroForm() {
  const el = document.getElementById("p-lucro");
  const conta = calcularLucro(lerNumero(campoPreco), lerNumero(campoCusto));
  el.hidden = !conta;
  if (!conta) return;
  el.className = `lucro-info ${classeMargem(conta.margem)}`;
  el.textContent = conta.lucro >= 0
    ? `Lucro de ${formatarPreco(conta.lucro)} por peça (margem de ${formatarPct(conta.margem)})`
    : `Prejuízo de ${formatarPreco(-conta.lucro)} por peça: o preço de venda está abaixo do custo.`;
}

// as opções mostram o preço/custo do produto como "padrão" quando vazias
function atualizarPlaceholdersVariacoes() {
  const preco = lerNumero(campoPreco), custo = lerNumero(campoCusto);
  const nomeCor = campoRotulo.value || "Cor";
  listaVariacoes.querySelectorAll(".linha-variacao").forEach((l) => {
    l.querySelector('[data-campo="preco"]').placeholder = preco ? preco.toFixed(2).replace(".", ",") : "do produto";
    l.querySelector('[data-campo="custo"]').placeholder = custo !== null ? custo.toFixed(2).replace(".", ",") : "do produto";
    l.querySelector(".rotulo-cor-linha").textContent = nomeCor;
  });
}

// ---------- Fotos do produto ----------

function arquivoValido(arquivo) {
  if (arquivo.size > 30 * 1024 * 1024) {
    toast("Foto muito grande (máx. 30 MB).", "erro");
    return false;
  }
  return true;
}

function renderizarFotosForm() {
  if (!fotosForm.length) {
    gradeFotos.innerHTML = '<p class="campo-ajuda">Nenhuma foto ainda.</p>';
    return;
  }
  gradeFotos.innerHTML = fotosForm.map((f, i) => `
    <div class="foto-item ${i === 0 ? "principal" : ""}">
      <img src="${esc(f.url || f.previa)}" alt="Foto ${i + 1}">
      ${i === 0 ? '<span class="foto-selo">Principal</span>'
                : `<button type="button" class="foto-acao" data-principal="${i}" title="Usar como principal">★</button>`}
      <button type="button" class="foto-acao foto-remover" data-remover-foto="${i}" title="Remover foto">×</button>
    </div>`).join("");
}

// ---------- Opções (tamanho / cor) ----------

function adicionarLinha(v = {}) {
  const linha = document.createElement("div");
  linha.className = "linha-variacao";
  if (v.id) linha.dataset.id = v.id;
  linha.dataset.fotoAtual = v.foto_url || "";
  const custo = v.id && dados.custosVariacao.has(v.id) ? dados.custosVariacao.get(v.id).toFixed(2) : "";
  linha.innerHTML = `
    <label><span>Tamanho</span><input placeholder="P, 40ml…" data-campo="tamanho" value="${esc(v.tamanho || "")}"></label>
    <label><span class="rotulo-cor-linha">Cor</span><input placeholder="Nude 02…" data-campo="cor" value="${esc(v.cor || "")}"></label>
    <label><span>Estoque</span><input type="number" min="0" step="1" data-campo="estoque" value="${v.estoque ?? 0}"></label>
    <label><span>Preço</span><input type="number" min="0" step="0.01" data-campo="preco" value="${v.preco !== null && v.preco !== undefined ? Number(v.preco).toFixed(2) : ""}"></label>
    <label><span>Custo</span><input type="number" min="0" step="0.01" data-campo="custo" value="${custo}"></label>
    <div class="lv-foto">
      <span>Foto</span>
      <button type="button" class="foto-opcao" title="Foto desta opção">${v.foto_url ? `<img src="${esc(v.foto_url)}" alt="">` : "+"}</button>
      <input type="file" accept="image/*" hidden>
    </div>
    <button type="button" class="remover-linha" aria-label="Remover opção" title="Remover">×</button>`;
  listaVariacoes.appendChild(linha);
  atualizarPlaceholdersVariacoes();
}

// "p" -> "P", "gg" -> "GG", "p/m" -> "P/M"; "40ml" fica como está
function normalizarTamanho(texto) {
  const t = texto.trim();
  if (!t) return null;
  return /^[a-z]{1,3}(\/[a-z]{1,3})?$/i.test(t) ? t.toUpperCase() : t;
}

function lerVariacoesDoForm() {
  return [...listaVariacoes.querySelectorAll(".linha-variacao")].map((l) => ({
    id: l.dataset.id ? Number(l.dataset.id) : null,
    tamanho: normalizarTamanho(l.querySelector('[data-campo="tamanho"]').value),
    cor: l.querySelector('[data-campo="cor"]').value.trim() || null,
    estoque: Math.max(0, parseInt(l.querySelector('[data-campo="estoque"]').value, 10) || 0),
    preco: lerNumero(l.querySelector('[data-campo="preco"]')),
    custo: lerNumero(l.querySelector('[data-campo="custo"]')),
    fotoAtual: l.dataset.fotoAtual || null,
    fotoNova: l._fotoNova || null,
  }));
}

// ---------- Salvar ----------

// Devolve a mensagem de erro, ou null se estiver tudo certo.
// "forbelle " vira "Forbelle" se essa marca já existir (não cria duplicada)
function lerMarca() {
  const texto = document.getElementById("p-marca").value.trim().replace(/\s+/g, " ");
  return marcas().find((m) => m.toLowerCase() === texto.toLowerCase()) ?? (texto || null);
}

function validar({ nome, preco, custo, categoria_id, visivel, peso_g }, variacoes) {
  if (!nome) return "Preencha o nome.";
  if (peso_g !== null && !(Number.isInteger(peso_g) && peso_g >= 1 && peso_g <= 30000)) {
    return "Peso inválido: use gramas, sem vírgula (ex.: 320), ou deixe vazio.";
  }
  if (preco !== null && !(preco >= 0)) return "Preço de venda inválido.";
  if (visivel && !(preco > 0)) return "Para mostrar na loja, preencha o preço de venda (ou desmarque \"Mostrar na loja\").";
  if (custo !== null && !(custo >= 0)) return "Preço de custo inválido.";
  if (!categoria_id) return "Escolha a categoria.";
  if (variacoes.some((v) => (v.preco !== null && !(v.preco >= 0)) || (v.custo !== null && !(v.custo >= 0)))) {
    return "Há preço ou custo inválido nas opções.";
  }
  if (variacoes.length > 1 && variacoes.some((v) => !v.tamanho && !v.cor)) {
    return "Cada opção precisa de tamanho ou cor (ou deixe só uma linha, para produto sem opções).";
  }
  const chaves = variacoes.map((v) => `${v.tamanho}|${v.cor}`);
  if (new Set(chaves).size !== chaves.length) return "Há opções repetidas (mesmo tamanho e cor).";
  return null;
}

async function aoSalvar(e) {
  e.preventDefault();
  const erro = document.getElementById("form-erro");
  erro.textContent = "";

  const campos = {
    visivel: document.getElementById("p-visivel").checked,
    nome: document.getElementById("p-nome").value.trim(),
    preco: lerNumero(campoPreco),
    custo: lerNumero(campoCusto),
    categoria_id: Number(document.getElementById("p-categoria").value) || null,
    descricao: document.getElementById("p-descricao").value.trim() || null,
    rotulo_cor: campoRotulo.value || null,
    peso_g: lerNumero(document.getElementById("p-peso")),
    marca: lerMarca(),
  };
  const variacoes = lerVariacoesDoForm();

  const problema = validar(campos, variacoes);
  if (problema) { erro.textContent = problema; return; }

  const botao = document.getElementById("botao-salvar");
  botao.disabled = true;
  botao.textContent = "Salvando…";
  try {
    const { nome, preco, categoria_id, descricao, visivel, rotulo_cor, peso_g, marca } = campos;
    await salvarProduto({
      original: editando,
      dados: { nome, preco: preco ?? 0, categoria_id, descricao, visivel, rotulo_cor, peso_g, marca },
      custo: campos.custo,
      fotos: fotosForm,
      variacoes,
      custosVariacao: dados.custosVariacao,
    });
    janelaForm.close();
    toast(editando ? "Produto atualizado." : "Produto cadastrado!");
    await carregar();
  } catch (err) {
    console.error(err);
    erro.textContent = `Erro ao salvar: ${err.message || err}`;
  } finally {
    botao.disabled = false;
    botao.textContent = "Salvar";
  }
}

// "Excluir produto": primeiro clique pede confirmação, o segundo apaga.
async function aoExcluir(e) {
  const botao = e.currentTarget;
  if (!editando || !confirmarComSegundoClique(botao, "Clique de novo para excluir")) return;
  botao.disabled = true;
  try {
    await excluirProduto(editando);
  } catch (erro) {
    console.error(erro);
    document.getElementById("form-erro").textContent = `Não foi possível excluir: ${erro.message}`;
    botao.disabled = false;
    return;
  }
  janelaForm.close();
  toast(`"${editando.nome}" excluído.`);
  await carregar();
}

// ---------- Eventos ----------

export function configurarFormulario() {
  document.getElementById("botao-excluir-produto").addEventListener("click", aoExcluir);
  campoPreco.addEventListener("input", () => { atualizarLucroForm(); atualizarPlaceholdersVariacoes(); });
  campoCusto.addEventListener("input", () => { atualizarLucroForm(); atualizarPlaceholdersVariacoes(); });
  campoRotulo.addEventListener("change", atualizarPlaceholdersVariacoes);

  document.getElementById("p-fotos").addEventListener("change", (e) => {
    for (const arquivo of e.target.files) {
      if (arquivoValido(arquivo)) fotosForm.push({ arquivo, previa: URL.createObjectURL(arquivo) });
    }
    e.target.value = "";
    renderizarFotosForm();
  });

  gradeFotos.addEventListener("click", (e) => {
    const principal = e.target.closest("[data-principal]");
    if (principal) {
      const [foto] = fotosForm.splice(Number(principal.dataset.principal), 1);
      fotosForm.unshift(foto);
    }
    const remover = e.target.closest("[data-remover-foto]");
    if (remover) fotosForm.splice(Number(remover.dataset.removerFoto), 1);
    renderizarFotosForm();
  });

  document.getElementById("add-variacao").addEventListener("click", () => adicionarLinha());
  document.getElementById("copiar-cor").addEventListener("click", async () => {
    const cor = document.getElementById("cor-fundo").textContent;
    try {
      await navigator.clipboard.writeText(cor);
      toast(`Cor ${cor} copiada.`);
    } catch {
      toast(`Não deu para copiar. O código é ${cor}`, "erro");
    }
  });
  document.getElementById("add-ppmg").addEventListener("click", () => {
    listaVariacoes.querySelectorAll(".linha-variacao:not([data-id])").forEach((l) => {
      const vazio = [...l.querySelectorAll('[data-campo="tamanho"], [data-campo="cor"]')].every((i) => !i.value.trim());
      if (vazio) l.remove();
    });
    ["P", "M", "G"].forEach((t) => adicionarLinha({ tamanho: t, estoque: 0 }));
  });

  listaVariacoes.addEventListener("click", (e) => {
    if (e.target.closest(".remover-linha")) { e.target.closest(".linha-variacao").remove(); return; }
    const botaoFoto = e.target.closest(".foto-opcao");
    if (botaoFoto) botaoFoto.parentElement.querySelector('input[type="file"]').click();
  });

  listaVariacoes.addEventListener("change", (e) => {
    if (e.target.type !== "file") return;
    const arquivo = e.target.files[0];
    const linha = e.target.closest(".linha-variacao");
    if (!arquivo || !arquivoValido(arquivo)) { e.target.value = ""; return; }
    linha._fotoNova = arquivo;
    linha.querySelector(".foto-opcao").innerHTML = `<img src="${URL.createObjectURL(arquivo)}" alt="">`;
  });

  janelaForm.addEventListener("click", (e) => {
    if (e.target === janelaForm || e.target.closest("[data-fechar]")) janelaForm.close();
  });

  document.getElementById("form-produto").addEventListener("submit", aoSalvar);
}
