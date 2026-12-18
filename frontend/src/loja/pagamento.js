// Pagamento pelo site: gaveta com os dados da cliente, CEP, frete e o botão
// que leva à página segura da InfinitePay.
// O preço mostrado aqui é só para a cliente ver: o servidor recalcula tudo.

import { esc, formatarPreco } from "../comum/formato.js";
import { precoDe } from "../comum/produto.js";
import { calcularFrete, criarPedido } from "../api/pagamento.js";
import { htmlOpcaoPresente, presenteEscolhido } from "./pedido.js";

const janela = document.getElementById("janela-pagamento");
const form = document.getElementById("form-pagamento");
const botaoEnviar = document.getElementById("pagamento-enviar");
const erro = document.getElementById("pagamento-erro");

const CHAVE_ULTIMO_PEDIDO = "zelie-ultimo-pedido";
const LINK_INFINITEPAY = /^https:\/\/checkout\.infinitepay\.io\//;

let obterItens = () => [];  // [{ item: {p, v, q}, produto, variacao, qtd }] (vem da sacola)
let aoVoltar = () => {};
let frete = null;           // resposta da função "frete" para o CEP atual
let consulta = 0;           // ignora respostas de CEPs antigos

const campo = (nome) => form.elements.namedItem(nome);
const soDigitos = (x) => String(x ?? "").replace(/\D/g, "");

function subtotal() {
  return obterItens().reduce((s, x) => s + precoDe(x.produto, x.variacao) * x.qtd, 0);
}

function opcaoEscolhida() {
  const id = form.querySelector("input[name='servico']:checked")?.value;
  return frete?.opcoes.find((o) => o.id === id) ?? null;
}

function mostrarErro(texto) {
  erro.textContent = texto || "";
  if (texto) erro.scrollIntoView({ block: "nearest", behavior: "smooth" });
}

// ---------- Resumo (produtos + frete) ----------

function renderizarResumo() {
  const produtos = subtotal();
  const opcao = opcaoEscolhida();
  const linhaFrete = !opcao
    ? `<span>Frete</span><span class="campo-ajuda">digite o CEP</span>`
    : opcao.a_combinar
      ? `<span>Entrega</span><span>a combinar pelo WhatsApp</span>`
      : `<span>Frete (${esc(opcao.nome)})</span><span>${formatarPreco(opcao.preco)}</span>`;
  const total = produtos + (opcao && !opcao.a_combinar ? opcao.preco : 0);
  document.getElementById("pagamento-resumo").innerHTML = `
    <div><span>Produtos</span><span>${formatarPreco(produtos)}</span></div>
    <div>${linhaFrete}</div>
    <div class="pagamento-total"><span>Total a pagar agora</span><strong>${formatarPreco(total)}</strong></div>
    ${opcao?.a_combinar ? `<p class="campo-ajuda">Em Goiânia e Aparecida, o valor da entrega depende do bairro: a loja te chama no WhatsApp para combinar e cobrar à parte.</p>` : ""}`;
  botaoEnviar.disabled = !opcao;
}

// ---------- CEP e frete ----------

function limparEntrega() {
  frete = null;
  document.getElementById("pagamento-endereco").hidden = true;
  document.getElementById("pagamento-opcoes").innerHTML = "";
  renderizarResumo();
}

async function buscarFrete() {
  const cep = soDigitos(campo("cep").value);
  limparEntrega();
  if (cep.length !== 8) return;
  const minha = ++consulta;
  const status = document.getElementById("pagamento-cep-status");
  status.textContent = "Calculando o frete…";
  status.classList.remove("erro-texto");
  mostrarErro("");
  try {
    const itens = obterItens().map(({ item }) => ({ p: item.p, v: item.v, q: item.q }));
    const resposta = await calcularFrete(cep, itens);
    if (minha !== consulta) return;
    frete = resposta;
    status.textContent = "";
    renderizarEndereco();
  } catch (e) {
    if (minha !== consulta) return;
    // o erro aparece logo abaixo do CEP (lá embaixo a cliente não veria)
    status.textContent = e.message;
    status.classList.add("erro-texto");
  }
}

function renderizarEndereco() {
  const temRua = Boolean(frete.logradouro);
  const temBairro = Boolean(frete.bairro);
  document.getElementById("pagamento-local").textContent =
    [frete.logradouro, frete.bairro, `${frete.cidade}/${frete.uf}`].filter(Boolean).join(" · ");
  document.getElementById("campo-rua").hidden = temRua;
  document.getElementById("campo-bairro").hidden = temBairro;
  campo("rua").required = !temRua;
  campo("bairro").required = !temBairro;

  document.getElementById("pagamento-opcoes").innerHTML = frete.opcoes.map((o, i) => `
    <label class="opcao-entrega">
      <input type="radio" name="servico" value="${esc(o.id)}" ${i === 0 ? "checked" : ""}>
      <span class="opcao-entrega-texto">
        <strong>${esc(o.nome)}</strong>
        <span class="campo-ajuda">${esc(o.prazo)}</span>
      </span>
      <span class="opcao-entrega-preco">${o.a_combinar ? "a combinar" : formatarPreco(o.preco)}</span>
    </label>`).join("");
  document.getElementById("pagamento-endereco").hidden = false;
  renderizarResumo();
}

// ---------- Envio ----------

function validar() {
  const nome = campo("nome").value.trim();
  const whats = soDigitos(campo("whatsapp").value);
  if (nome.length < 2) return ["nome", "Digite seu nome."];
  if (!(whats.length >= 10 && whats.length <= 13)) return ["whatsapp", "Digite seu WhatsApp com DDD."];
  if (!frete) return ["cep", "Digite o CEP para calcular a entrega."];
  if (!frete.logradouro && campo("rua").value.trim().length < 2) return ["rua", "Digite a rua."];
  if (!frete.bairro && campo("bairro").value.trim().length < 2) return ["bairro", "Digite o bairro."];
  if (!campo("numero").value.trim()) return ["numero", "Digite o número (ou \"s/n\")."];
  if (!opcaoEscolhida()) return ["cep", "Escolha a forma de entrega."];
  return null;
}

async function enviar(e) {
  e.preventDefault();
  const problema = validar();
  if (problema) {
    mostrarErro(problema[1]);
    campo(problema[0])?.focus();
    return;
  }
  mostrarErro("");
  botaoEnviar.disabled = true;
  botaoEnviar.textContent = "Preparando o pagamento…";
  try {
    const resposta = await criarPedido({
      itens: obterItens().map(({ item }) => ({ p: item.p, v: item.v, q: item.q })),
      cliente: {
        nome: campo("nome").value,
        whatsapp: campo("whatsapp").value,
        aceita_novidades: campo("novidades").checked,
      },
      entrega: {
        cep: soDigitos(campo("cep").value),
        servico: opcaoEscolhida().id,
        numero: campo("numero").value,
        complemento: campo("complemento").value,
        rua: campo("rua").value,
        bairro: campo("bairro").value,
      },
      presente: presenteEscolhido(),
    });
    if (!LINK_INFINITEPAY.test(String(resposta?.link))) throw new Error("Não foi possível abrir o pagamento. Tente de novo.");
    try { localStorage.setItem(CHAVE_ULTIMO_PEDIDO, resposta.codigo); } catch { /* sem storage */ }
    window.location.href = resposta.link;
  } catch (e) {
    botaoEnviar.textContent = "Ir para o pagamento";
    // frete mudou (ou o estoque): recalcula e mostra o aviso depois
    if (/frete pode ter mudado/i.test(e.message)) await buscarFrete();
    mostrarErro(e.message);
    botaoEnviar.disabled = !opcaoEscolhida();
  }
}

// ---------- Abrir / fechar ----------

export function abrirPagamento() {
  mostrarErro("");
  botaoEnviar.textContent = "Ir para o pagamento";
  document.getElementById("pagamento-presente").innerHTML = htmlOpcaoPresente("presente-pagamento");
  // a sacola pode ter mudado desde o último cálculo
  if (frete) buscarFrete(); else renderizarResumo();
  janela.showModal();
}

// itens: função que devolve os itens atuais da sacola; voltar: reabre a sacola
export function configurarPagamento({ itens, voltar }) {
  obterItens = itens;
  aoVoltar = voltar;

  form.addEventListener("submit", enviar);
  form.addEventListener("change", (e) => {
    if (e.target.name === "servico") renderizarResumo();
  });

  const cep = campo("cep");
  cep.addEventListener("input", () => {
    // 01001000 -> 01001-000
    const d = soDigitos(cep.value).slice(0, 8);
    cep.value = d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
    if (d.length === 8 && d !== frete?.cepConsultado) buscarFrete().then(() => { if (frete) frete.cepConsultado = d; });
    else if (d.length < 8 && frete) limparEntrega();
  });

  janela.addEventListener("click", (e) => {
    if (e.target === janela || e.target.closest("[data-fechar]")) janela.close();
    if (e.target.closest("[data-voltar]")) { janela.close(); aoVoltar(); }
  });
}
