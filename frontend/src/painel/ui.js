// Pequenos utilitários de tela do painel.

import { esc } from "../comum/formato.js";

const TELAS = ["config", "login", "sem-permissao", "painel"];

export function mostrarTela(nome) {
  TELAS.forEach((t) => { document.getElementById(`tela-${t}`).hidden = t !== nome; });
  // config, login e "sem permissão" ficam dentro da tela de entrada (logo + formulário)
  document.getElementById("entrada").hidden = nome === "painel";
}

// Lê um campo numérico aceitando vírgula. Vazio = null.
export function lerNumero(input) {
  const texto = String(input.value).trim().replace(",", ".");
  return texto === "" ? null : Number(texto);
}

// Primeiro clique troca o texto do botão ("Confirmar?"); só o segundo confirma.
export function confirmarComSegundoClique(botao, textoConfirmar) {
  if (botao.dataset.confirmar === "1") return true;
  const original = botao.textContent;
  botao.dataset.confirmar = "1";
  botao.textContent = textoConfirmar;
  setTimeout(() => {
    if (botao.isConnected) { botao.dataset.confirmar = ""; botao.textContent = original; }
  }, 4000);
  return false;
}

export function miniatura(url, nome) {
  return url
    ? `<img src="${esc(url)}" alt="" loading="lazy">`
    : `<div class="sem-foto">${esc((nome || "?").charAt(0).toUpperCase())}</div>`;
}

// Número no formato do Excel brasileiro: 12,50
export const numCSV = (v) => (v === null || v === undefined || isNaN(v) ? "" : Number(v).toFixed(2).replace(".", ","));

export function baixarCSV(nomeArquivo, cabecalho, linhas) {
  const campo = (t) => {
    let s = String(t ?? "");
    // Texto começando com = + - @ vira fórmula no Excel (ex.: nome de cliente
    // "=HYPERLINK(...)"). O ' na frente faz o Excel tratar como texto.
    // Números negativos (-12,50) continuam números.
    if (/^[=+\-@\t\r]/.test(s) && !/^-\d+(,\d+)?$/.test(s)) s = "'" + s;
    return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  // ";" e vírgula decimal: abre direto no Excel em português
  const csv = "﻿" + [cabecalho, ...linhas].map((l) => l.map(campo).join(";")).join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = nomeArquivo;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
