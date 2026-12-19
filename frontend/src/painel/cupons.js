// Aba Cupons: criar, ligar/desligar e excluir códigos de desconto do site.

import { criarCupom, excluirCupom, ligarCupom, listarCupons } from "../api/cupons.js";
import { dataLocal, esc, formatarData, formatarPct, formatarPreco } from "../comum/formato.js";
import { toast } from "../comum/toast.js";
import { podeEditar } from "./estado.js";
import { confirmarComSegundoClique, lerNumero } from "./ui.js";

const $ = (id) => document.getElementById(id);
let cupons = [];

const vencido = (c) => c.valido_ate !== null && c.valido_ate < dataLocal();
const esgotado = (c) => c.limite_usos !== null && c.usos >= c.limite_usos;

function situacao(c) {
  if (!c.ativo) return ["Desligado", "selo-apagado"];
  if (vencido(c)) return ["Vencido", "selo-apagado"];
  if (esgotado(c)) return ["Todo usado", "selo-apagado"];
  return ["Valendo", "selo-neutro"];
}

function htmlCupom(c) {
  const [texto, classe] = situacao(c);
  const desconto = c.tipo === "percentual" ? `${formatarPct(Number(c.valor))} de desconto` : `${formatarPreco(c.valor)} de desconto`;
  const regras = [
    Number(c.minimo) > 0 ? `a partir de ${formatarPreco(c.minimo)}` : "sem compra mínima",
    c.valido_ate ? `até ${formatarData(c.valido_ate)}` : "sem prazo",
  ].join(" · ");
  const usos = `${c.usos}${c.limite_usos ? ` de ${c.limite_usos}` : ""} ${c.usos === 1 && !c.limite_usos ? "uso" : "usos"}`;
  return `<article class="cupom" data-cupom="${c.id}">
    <div class="cupom-info">
      <div class="ped-titulo"><strong>${esc(c.codigo)}</strong><span class="selo-pedido ${classe}">${texto}</span></div>
      <span>${desconto}</span>
      <span class="ped-cinza">${regras}</span>
    </div>
    <div class="cupom-usos"><span>${usos}</span><span class="ped-cinza">${formatarPreco(c.descontado)} em descontos</span></div>
    ${podeEditar() ? `<div class="cupom-acoes">
      <button type="button" class="botao botao-contorno botao-pequeno" data-ligar="${c.ativo ? "0" : "1"}">${c.ativo ? "Desligar" : "Ligar"}</button>
      <button type="button" class="link-acao" data-excluir>Excluir</button>
    </div>` : ""}
  </article>`;
}

export async function carregarCupons() {
  try {
    cupons = await listarCupons();
  } catch (erro) {
    console.error(erro);
    $("lista-cupons").innerHTML = '<p class="vazio">Não foi possível carregar os cupons.</p>';
    return;
  }
  $("lista-cupons").innerHTML = cupons.length ? cupons.map(htmlCupom).join("")
    : '<p class="vazio">Nenhum cupom ainda. A cliente só consegue usar os códigos criados aqui.</p>';
}

function lerFormulario() {
  const codigo = $("cupom-codigo").value.trim().toUpperCase();
  const tipo = $("cupom-tipo").value;
  const valor = lerNumero($("cupom-valor"));
  const minimo = lerNumero($("cupom-minimo")) ?? 0;
  const limite = lerNumero($("cupom-limite"));
  const validade = $("cupom-validade").value || null;
  if (!/^[A-Z0-9]{3,20}$/.test(codigo)) return ["cupom-codigo", "O código precisa ter de 3 a 20 letras sem acento ou números, sem espaço."];
  if (!(valor > 0) || valor > 99999) return ["cupom-valor", "Digite o desconto."];
  if (tipo === "percentual" && valor > 100) return ["cupom-valor", "A porcentagem vai até 100."];
  if (!(minimo >= 0) || minimo > 99999) return ["cupom-minimo", "Confira a compra mínima."];
  if (validade && validade < dataLocal()) return ["cupom-validade", "Essa data já passou."];
  if (limite !== null && !(Number.isInteger(limite) && limite > 0)) return ["cupom-limite", "Digite um número inteiro de usos, ou deixe vazio."];
  return { codigo, tipo, valor, minimo, valido_ate: validade, limite_usos: limite };
}

async function criar(e) {
  e.preventDefault();
  if (!podeEditar()) return;
  const campos = lerFormulario();
  if (Array.isArray(campos)) {
    $("cupom-erro").textContent = campos[1];
    $(campos[0]).focus();
    return;
  }
  $("cupom-erro").textContent = "";
  $("cupom-criar").disabled = true;
  try {
    await criarCupom(campos);
    toast(`Cupom ${campos.codigo} criado.`);
    $("form-cupom").reset();
    await carregarCupons();
  } catch (erro) {
    console.error(erro);
    $("cupom-erro").textContent = erro.code === "23505" ? "Já existe um cupom com esse código." : "Não foi possível criar. Tente de novo.";
  }
  $("cupom-criar").disabled = false;
}

export function configurarCupons() {
  $("form-cupom").addEventListener("submit", criar);
  $("lista-cupons").addEventListener("click", async (e) => {
    const botao = e.target.closest("[data-ligar], [data-excluir]");
    if (!botao || !podeEditar()) return;
    const id = Number(botao.closest("[data-cupom]").dataset.cupom);
    const excluir = "excluir" in botao.dataset;
    if (excluir && !confirmarComSegundoClique(botao, "Excluir mesmo?")) return;
    botao.disabled = true;
    try {
      if (excluir) await excluirCupom(id); else await ligarCupom(id, botao.dataset.ligar === "1");
      toast(excluir ? "Cupom excluído." : botao.dataset.ligar === "1" ? "Cupom ligado." : "Cupom desligado.");
      await carregarCupons();
    } catch (erro) {
      console.error(erro);
      toast("Não foi possível alterar o cupom.", "erro");
      botao.disabled = false;
    }
  });
}
