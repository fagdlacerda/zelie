// Cupom de desconto na página de compra. Quem decide é o banco (conferir_cupom);
// ao criar o pedido, o servidor confere de novo.

import { conferirCupom } from "../api/cupons.js";
import { formatarPreco } from "../comum/formato.js";
import { totalDosProdutos } from "../loja/sacola.js";

const $ = (id) => document.getElementById(id);
let aplicado = null;     // { codigo, desconto }
let subtotalConferido = 0;
let consulta = 0;        // ignora respostas de consultas antigas
let aoMudar = () => {};

// O desconto nunca passa do valor dos produtos (a sacola pode ter acabado de diminuir).
export function cupomAtual() {
  return aplicado && { codigo: aplicado.codigo, desconto: Math.min(aplicado.desconto, totalDosProdutos()) };
}

function desenhar(aviso = "") {
  $("cupom-campo").hidden = Boolean(aplicado);
  $("cupom-aplicado").hidden = !aplicado;
  if (aplicado) $("cupom-texto").textContent = `Cupom ${aplicado.codigo}: menos ${formatarPreco(aplicado.desconto)}`;
  $("cupom-aviso").textContent = aviso;
}

async function conferir(codigo) {
  const minha = ++consulta;
  const subtotal = totalDosProdutos();
  let aviso = "";
  let novo = null;
  try {
    const r = await conferirCupom(codigo, subtotal);
    if (r.motivo) aviso = r.motivo; else novo = { codigo: r.codigo, desconto: r.desconto };
  } catch (erro) {
    console.error(erro);
    aviso = "Não foi possível conferir o cupom agora. Tente de novo.";
  }
  if (minha !== consulta) return;
  aplicado = novo;
  subtotalConferido = subtotal;
  desenhar(aviso);
  aoMudar();
}

async function aplicar() {
  const codigo = $("pag-cupom").value.trim();
  if (!codigo) { desenhar("Digite o código do cupom."); $("pag-cupom").focus(); return; }
  $("cupom-aplicar").disabled = true;
  await conferir(codigo);
  $("cupom-aplicar").disabled = false;
  (aplicado ? $("cupom-remover") : $("pag-cupom")).focus();
}

// A sacola mudou: o desconto em % muda, e a compra mínima pode não valer mais.
export function atualizarCupom() {
  if (!aplicado || Math.abs(totalDosProdutos() - subtotalConferido) < 0.005) return Promise.resolve();
  return conferir(aplicado.codigo);
}

// O servidor recusou o pedido: confere se o cupom ainda vale.
export function reconferirCupom() {
  return aplicado ? conferir(aplicado.codigo) : Promise.resolve();
}

export function configurarCupom(callback) {
  aoMudar = callback;
  $("cupom-aplicar").addEventListener("click", aplicar);
  $("pag-cupom").addEventListener("keydown", (e) => {
    if (e.key !== "Enter") return;
    e.preventDefault();   // Enter aqui aplica o cupom, não envia o pedido
    aplicar();
  });
  $("cupom-remover").addEventListener("click", () => {
    consulta++;
    aplicado = null;
    $("pag-cupom").value = "";
    desenhar();
    aoMudar();
    $("pag-cupom").focus();
  });
}
