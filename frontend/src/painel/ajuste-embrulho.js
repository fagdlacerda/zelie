// Ajuste do embrulho para presente (ao lado dos pedidos): ligar/desligar, preço e
// quantos itens cabem em cada um. Vale na loja assim que salva.

import { lerEmbrulho, salvarEmbrulho } from "../api/embrulho.js";
import { toast } from "../comum/toast.js";
import { podeEditar } from "./estado.js";

const $ = (id) => document.getElementById(id);
let mexeu = false;   // não apaga o que a dona está digitando quando a aba recarrega

function mostrarSituacao() {
  $("embrulho-situacao").textContent = $("embrulho-ativo").checked ? "As clientes veem a opção na sacola" : "A opção não aparece na sacola";
}

export async function carregarAjusteEmbrulho() {
  if (mexeu) return;
  try {
    const c = await lerEmbrulho();
    $("embrulho-ativo").checked = c.ativo;
    $("embrulho-preco").value = c.preco.toFixed(2).replace(".", ",");
    $("embrulho-max").value = c.max_itens;
    $("campos-embrulho").disabled = !podeEditar();
    mostrarSituacao();
  } catch (erro) {
    console.error(erro);
    $("embrulho-situacao").textContent = "Não foi possível carregar.";
  }
}

async function salvar(e) {
  e.preventDefault();
  if (!podeEditar()) return;
  const texto = $("embrulho-preco").value.trim().replace(/^R\$\s*/i, "").replace(",", ".");
  const preco = Number(texto);
  const max = Number($("embrulho-max").value);
  const erro = !/^\d+(\.\d{1,2})?$/.test(texto) || preco > 9999 ? "Digite o preço assim: 8,00."
    : !Number.isInteger(max) || max < 1 || max > 99 ? "Digite quantos itens cabem (de 1 a 99)." : "";
  $("embrulho-erro").textContent = erro;
  if (erro) return;
  const botao = $("embrulho-salvar");
  botao.disabled = true;
  try {
    await salvarEmbrulho({ ativo: $("embrulho-ativo").checked, preco, max_itens: max });
    mexeu = false;
    toast("Embrulho para presente salvo.");
    await carregarAjusteEmbrulho();
  } catch (e2) {
    console.error(e2);
    $("embrulho-erro").textContent = "Não foi possível salvar. Tente de novo.";
  }
  botao.disabled = false;
}

export function configurarAjusteEmbrulho() {
  $("form-embrulho").addEventListener("input", () => {
    mexeu = true;
    mostrarSituacao();
  });
  $("form-embrulho").addEventListener("submit", salvar);
}
