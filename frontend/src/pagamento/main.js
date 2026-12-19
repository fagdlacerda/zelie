// Página de compra (pagamento.html): a sacola grande à esquerda e, à direita, a
// escolha entre pagar pelo site (dados, CEP, frete) ou combinar no WhatsApp.
// O preço mostrado aqui é só para a cliente ver: o servidor recalcula tudo.

import { CONFIG } from "../config.js";
import { siteConfigurado } from "../api/cliente.js";
import { listarProdutosDaLoja } from "../api/catalogo.js";
import { calcularFrete, criarPedido } from "../api/pagamento.js";
import { esc, formatarPreco } from "../comum/formato.js";
import { precoDe } from "../comum/produto.js";
import { fotoDe } from "../loja/regras.js";
import { cliqueNosItens, definirProdutos, htmlItens, itensDaSacola, recarregarSacola, textoDaOpcao, totalDosProdutos } from "../loja/sacola.js";
import { enviarWhatsApp, montarMensagem } from "../loja/pedido.js";
import { guardarResumo } from "../pedido/resumo.js";
import { atualizarCupom, configurarCupom, cupomAtual, reconferirCupom } from "./cupom.js";
import { atualizarEmbrulho, configurarEmbrulho, dadosDoEmbrulho, embrulhoAtual, linhasDoEmbrulho, problemaDoEmbrulho, recarregarEmbrulho } from "./embrulho.js";

const $ = (id) => document.getElementById(id);
const form = $("form-pagamento");
const botaoEnviar = $("pagamento-enviar");
const LINK_INFINITEPAY = /^https:\/\/checkout\.infinitepay\.io\//;
const TEXTO_BOTAO = "Ir para o pagamento";

let frete = null;        // resposta da função "frete" para o CEP atual
let calculando = false;
let enviando = false;
let consulta = 0;        // ignora respostas de consultas antigas
let espera = null;

const campo = (nome) => form.elements.namedItem(nome);
const soDigitos = (x) => String(x ?? "").replace(/\D/g, "");
const idsDosItens = () => itensDaSacola().map(({ item }) => ({ p: item.p, v: item.v, q: item.q }));

function opcaoEscolhida() {
  const id = form.querySelector("input[name='servico']:checked")?.value;
  return frete?.opcoes.find((o) => o.id === id) ?? null;
}

function mostrarErro(texto) {
  $("pagamento-erro").textContent = texto || "";
  if (texto) $("pagamento-erro").scrollIntoView({ block: "nearest", behavior: "smooth" });
}

// ---------- Sacola (lado esquerdo) ----------

function renderizarSacola() {
  const itens = itensDaSacola();
  const vazia = !itens.length;
  document.body.classList.toggle("sacola-vazia", vazia);
  $("painel-compra").hidden = vazia;
  $("sacola-fim").hidden = vazia;
  const total = itens.reduce((s, x) => s + x.qtd, 0);
  $("sacola-quantos").textContent = vazia ? "" : `${total} ${total === 1 ? "item" : "itens"}`;
  $("sacola-itens").innerHTML = vazia
    ? `<div class="sc-vazia"><p>Sua sacola está vazia. Escolha seus favoritos na loja e eles aparecem aqui.</p>
       <a class="pp-botao-contorno" href="catalogo.html">Ver os produtos</a></div>`
    : htmlItens(itens);
  $("sacola-subtotal").textContent = formatarPreco(totalDosProdutos(itens));
  atualizarEmbrulho(itens);
  renderizarResumo();
}

function sacolaMudou() {
  renderizarSacola();
  atualizarCupom();
  // quantidade diferente = caixa e peso diferentes: refaz o frete, sem apagar o endereço
  if (!frete || !itensDaSacola().length) return;
  calculando = true;
  renderizarResumo();
  clearTimeout(espera);
  espera = setTimeout(() => buscarFrete({ manter: true }), 500);
}

// ---------- Resumo (produtos + frete) ----------

function renderizarResumo() {
  const produtos = totalDosProdutos();
  const opcao = calculando ? null : opcaoEscolhida();
  const linhaFrete = calculando
    ? `<span>Frete</span><span class="cp-suave">calculando…</span>`
    : !opcao
      ? `<span>Frete</span><span class="cp-suave">digite o CEP</span>`
      : opcao.a_combinar
        ? `<span>Entrega</span><span>a combinar no WhatsApp</span>`
        : `<span>Frete · ${esc(opcao.nome)}</span><span>${formatarPreco(opcao.preco)}</span>`;
  const embrulho = embrulhoAtual();
  const cupom = cupomAtual();
  const total = produtos - (cupom?.desconto ?? 0) + (embrulho?.total ?? 0) + (opcao && !opcao.a_combinar ? opcao.preco : 0);
  $("pagamento-resumo").innerHTML = `
    <div><span>Produtos</span><span>${formatarPreco(produtos)}</span></div>
    ${cupom ? `<div><span>Cupom ${esc(cupom.codigo)}</span><span>− ${formatarPreco(cupom.desconto)}</span></div>` : ""}
    ${embrulho ? `<div><span>${embrulho.texto}</span><span>${embrulho.total > 0 ? formatarPreco(embrulho.total) : "grátis"}</span></div>` : ""}
    <div>${linhaFrete}</div>
    <div class="cp-total"><span>Total a pagar agora</span><strong>${formatarPreco(total)}</strong></div>
    ${opcao?.a_combinar ? `<p class="cp-ajuda">Em Goiânia e Aparecida, o valor da entrega depende do bairro: a loja te chama no WhatsApp para combinar e cobrar à parte.</p>` : ""}`;
  botaoEnviar.disabled = enviando || !opcao;
}

// ---------- CEP e frete ----------

function limparEntrega() {
  consulta++;            // uma resposta que ainda estiver a caminho não vale mais
  clearTimeout(espera);
  frete = null;
  calculando = false;
  $("pagamento-endereco").hidden = true;
  $("pagamento-opcoes").innerHTML = "";
  renderizarResumo();
}

async function buscarFrete({ manter = false } = {}) {
  const cep = soDigitos(campo("cep").value);
  const servico = opcaoEscolhida()?.id;
  if (!manter) limparEntrega();
  if (cep.length !== 8) return;
  const minha = ++consulta;
  const status = $("pagamento-cep-status");
  calculando = true;
  status.textContent = "Calculando o frete…";
  status.classList.remove("cp-erro");
  mostrarErro("");
  renderizarResumo();
  try {
    const resposta = await calcularFrete(cep, idsDosItens());
    if (minha !== consulta) return;
    frete = { ...resposta, cep };
    calculando = false;
    status.textContent = "";
    renderizarEndereco(servico);
  } catch (e) {
    if (minha !== consulta) return;
    limparEntrega();
    // o erro aparece logo abaixo do CEP (lá embaixo a cliente não veria)
    status.textContent = e.message;
    status.classList.add("cp-erro");
  }
}

function renderizarEndereco(servico) {
  const temRua = Boolean(frete.logradouro);
  const temBairro = Boolean(frete.bairro);
  $("pagamento-local").textContent = [frete.logradouro, frete.bairro, `${frete.cidade}/${frete.uf}`].filter(Boolean).join(" · ");
  $("campo-rua").hidden = temRua;
  $("campo-bairro").hidden = temBairro;
  const marcada = frete.opcoes.some((o) => o.id === servico) ? servico : frete.opcoes[0]?.id;
  $("pagamento-opcoes").innerHTML = frete.opcoes.map((o) => `
    <label class="cp-opcao">
      <input type="radio" name="servico" value="${esc(o.id)}" ${o.id === marcada ? "checked" : ""}>
      <span class="cp-opcao-texto"><span>${esc(o.nome)}</span><small>${esc(o.prazo)}</small></span>
      <span>${o.a_combinar ? "a combinar" : formatarPreco(o.preco)}</span>
    </label>`).join("");
  $("pagamento-endereco").hidden = false;
  renderizarResumo();
}

// ---------- Envio ----------

// Marca o que falta no embrulho e leva até lá (ele fica do lado da sacola).
function embrulhoIncompleto(idErro) {
  const problema = problemaDoEmbrulho();
  $(idErro).textContent = problema?.texto ?? "";
  problema?.campo?.focus();
  return Boolean(problema);
}

function validar() {
  const whats = soDigitos(campo("whatsapp").value);
  if (campo("nome").value.trim().length < 2) return ["nome", "Digite seu nome."];
  if (!(whats.length >= 10 && whats.length <= 13)) return ["whatsapp", "Digite seu WhatsApp com DDD."];
  if (!frete) return ["cep", "Digite o CEP para calcular a entrega."];
  if (!frete.logradouro && campo("rua").value.trim().length < 2) return ["rua", "Digite a rua."];
  if (!frete.bairro && campo("bairro").value.trim().length < 2) return ["bairro", "Digite o bairro."];
  if (!campo("numero").value.trim()) return ["numero", "Digite o número (ou \"s/n\")."];
  if (!opcaoEscolhida()) return ["cep", "Escolha a forma de entrega."];
  return null;
}

function definirEnviando(sim) {
  enviando = sim;
  botaoEnviar.textContent = sim ? "Preparando o pagamento…" : TEXTO_BOTAO;
  // enquanto o pedido é criado, a sacola não muda
  $("sacola-itens").inert = sim;
  $("embrulho").inert = sim;
  renderizarResumo();
}

async function enviar(e) {
  e.preventDefault();
  if (enviando || calculando) return;
  const problema = validar();
  if (problema) {
    mostrarErro(problema[1]);
    campo(problema[0])?.focus();
    return;
  }
  if (embrulhoIncompleto("pagamento-erro")) return;
  const itens = itensDaSacola();
  const embrulho = embrulhoAtual();
  const cupom = cupomAtual();
  const opcao = opcaoEscolhida();
  definirEnviando(true);
  try {
    const resposta = await criarPedido({
      itens: idsDosItens(),
      cliente: {
        nome: campo("nome").value,
        whatsapp: campo("whatsapp").value,
        aceita_novidades: campo("novidades").checked,
      },
      entrega: {
        cep: soDigitos(campo("cep").value),
        servico: opcao.id,
        numero: campo("numero").value,
        complemento: campo("complemento").value,
        rua: campo("rua").value,
        bairro: campo("bairro").value,
      },
      embrulho: dadosDoEmbrulho(),
      cupom: cupom?.codigo ?? null,
    });
    if (!LINK_INFINITEPAY.test(String(resposta?.link))) throw new Error("Não foi possível abrir o pagamento. Tente de novo.");
    // para a página "Obrigada" mostrar o que foi comprado (fica só neste aparelho)
    guardarResumo({
      codigo: resposta.codigo,
      frete: opcao.a_combinar ? null : opcao.preco,
      embrulho: embrulho && { texto: embrulho.texto, total: embrulho.total },
      cupom,
      itens: itens.map(({ produto, variacao, qtd }) => ({
        nome: produto.nome, opcao: textoDaOpcao(variacao), foto: fotoDe(produto, variacao), qtd, total: precoDe(produto, variacao) * qtd,
      })),
    });
    window.location.href = resposta.link;
  } catch (erro) {
    definirEnviando(false);
    // frete mudou (ou o estoque): recalcula e mostra o aviso depois
    if (/frete pode ter mudado/i.test(erro.message)) await buscarFrete({ manter: true });
    // as donas mudaram o preço ou desligaram o embrulho com a página aberta
    if (/embrulho/i.test(erro.message)) { await recarregarEmbrulho(); renderizarResumo(); }
    if (/cupom/i.test(erro.message)) await reconferirCupom();
    mostrarErro(erro.message);
  }
}

// ---------- Eventos ----------

form.addEventListener("submit", enviar);
form.addEventListener("change", (e) => { if (e.target.name === "servico") renderizarResumo(); });

campo("cep").addEventListener("input", () => {
  // 01001000 -> 01001-000
  const d = soDigitos(campo("cep").value).slice(0, 8);
  campo("cep").value = d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
  if (d === frete?.cep) return;
  $("pagamento-cep-status").textContent = "";
  if (d.length === 8) buscarFrete(); else limparEntrega();
});

$("sacola-itens").addEventListener("click", (e) => {
  if (cliqueNosItens(e, $("sacola-itens"), sacolaMudou) && !$("sacola-itens").contains(document.activeElement)) $("titulo-sacola").focus();
});

document.querySelectorAll("input[name='modo']").forEach((r) => r.addEventListener("change", () => {
  $("modo-site").hidden = r.value !== "site";
  $("modo-conversa").hidden = r.value !== "conversa";
}));

$("enviar-whatsapp").addEventListener("click", () => {
  if (embrulhoIncompleto("conversa-erro")) return;
  const cupom = cupomAtual();
  const linhas = linhasDoEmbrulho();
  if (cupom) linhas.push(...(linhas.length ? [""] : []), `Cupom ${cupom.codigo}: − ${formatarPreco(cupom.desconto)}`);
  enviarWhatsApp(montarMensagem(itensDaSacola(), (embrulhoAtual()?.total ?? 0) - (cupom?.desconto ?? 0), linhas));
});

// voltou da InfinitePay pelo "voltar" do navegador: a página reaparece como estava
window.addEventListener("pageshow", (e) => {
  if (!e.persisted) return;
  recarregarSacola();
  definirEnviando(false);
  renderizarSacola();
});

// ---------- Início ----------

function avisar(texto) { $("sacola-itens").innerHTML = `<div class="sc-vazia"><p>${esc(texto)}</p></div>`; }

async function iniciar() {
  $("escolha-compra").hidden = !CONFIG.whatsapp;
  configurarCupom(renderizarResumo);
  if (!siteConfigurado) { avisar("O site ainda não foi configurado."); return; }
  try {
    const [lista] = await Promise.all([listarProdutosDaLoja(), configurarEmbrulho(renderizarResumo)]);
    definirProdutos(lista);
  } catch (erro) {
    console.error(erro);
    avisar("Não foi possível carregar sua sacola agora. Tente de novo em instantes.");
    return;
  }
  $("sacola-aviso").hidden = !recarregarSacola();
  renderizarSacola();
  // o navegador pode ter preenchido o CEP sozinho ao recarregar
  if (soDigitos(campo("cep").value).length === 8 && itensDaSacola().length) buscarFrete();
}

iniciar();
