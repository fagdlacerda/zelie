// Pedido: mensagem, embalagem para presente e envio pelo WhatsApp ou Instagram.

import { CONFIG } from "../config.js";
import { formatarPreco } from "../comum/formato.js";
import { rotuloVariacao, precoDe } from "../comum/produto.js";
import { toast } from "../comum/toast.js";

// ---------- Embalagem para presente (lembrada no navegador) ----------

const CHAVE_PRESENTE = "zelie-presente";
let querPresente = false;
try { querPresente = localStorage.getItem(CHAVE_PRESENTE) === "1"; } catch { /* sem storage */ }

export const presenteEscolhido = () => querPresente;

// Marca/desmarca e lembra no navegador (todas as caixinhas da página acompanham).
export function definirPresente(sim) {
  querPresente = sim;
  document.querySelectorAll("[data-presente]").forEach((c) => { c.checked = sim; });
  try { localStorage.setItem(CHAVE_PRESENTE, sim ? "1" : "0"); } catch { /* sem storage */ }
}

export function htmlOpcaoPresente(id) {
  return `<label class="opcao-presente" for="${id}">
    <input type="checkbox" id="${id}" data-presente ${querPresente ? "checked" : ""}>
    <span>🎁 Quero embalagem para presente</span></label>`;
}

// ---------- Mensagem ----------

// itens: [{ produto, variacao, qtd }]
export function montarMensagem(itens) {
  const linhas = ["Olá! Vim pelo site da Zeliê e quero fazer este pedido:", ""];
  let total = 0;
  itens.forEach(({ produto, variacao, qtd }) => {
    const preco = precoDe(produto, variacao);
    const opcao = variacao ? rotuloVariacao(variacao) : "";
    total += preco * qtd;
    linhas.push(`• ${qtd}x ${produto.nome}${opcao ? ` (${opcao})` : ""} — ${formatarPreco(preco * qtd)}`);
  });
  linhas.push("", `Total: ${formatarPreco(total)}`);
  if (querPresente) linhas.push("", "🎁 Quero embalagem para presente.");
  linhas.push("", "Pode confirmar a disponibilidade? 💕");
  return linhas.join("\n");
}

// ---------- Envio ----------

export function enviarWhatsApp(mensagem) {
  const numero = String(CONFIG.whatsapp).replace(/\D/g, "");
  window.open(`https://wa.me/${numero}?text=${encodeURIComponent(mensagem)}`, "_blank", "noopener");
}

// O Instagram não permite que sites escrevam a mensagem: copiamos e explicamos como colar.
const janelaInstagram = document.getElementById("janela-instagram");

async function copiarTexto(texto) {
  try {
    await navigator.clipboard.writeText(texto);
    return true;
  } catch {
    // reserva para navegadores sem a API de área de transferência
    const area = document.getElementById("instagram-texto");
    area.focus();
    area.select();
    try { return document.execCommand("copy"); } catch { return false; }
  }
}

export async function enviarInstagram(mensagem) {
  document.getElementById("instagram-texto").value = mensagem;
  const janelaSacola = document.getElementById("janela-sacola");
  if (janelaSacola.open) janelaSacola.close();
  janelaInstagram.showModal();
  const ok = await copiarTexto(mensagem);
  document.getElementById("instagram-status").textContent = ok
    ? "✓ Seu pedido foi copiado!"
    : "Copie o texto abaixo (segure em cima dele e toque em Copiar).";
}

export function configurarPedido() {
  document.addEventListener("change", (e) => {
    if (!e.target.matches("[data-presente]")) return;
    definirPresente(e.target.checked);
  });

  janelaInstagram.addEventListener("click", async (e) => {
    if (e.target === janelaInstagram || e.target.closest("[data-fechar]")) { janelaInstagram.close(); return; }
    if (e.target.closest("#instagram-copiar")) {
      const ok = await copiarTexto(document.getElementById("instagram-texto").value);
      toast(ok ? "Copiado!" : "Não consegui copiar; selecione o texto e copie.", ok ? "ok" : "erro");
    }
    if (e.target.closest("#instagram-abrir")) {
      const usuario = String(CONFIG.instagram).replace(/^@/, "");
      window.open(`https://ig.me/m/${encodeURIComponent(usuario)}`, "_blank", "noopener");
    }
  });
}
