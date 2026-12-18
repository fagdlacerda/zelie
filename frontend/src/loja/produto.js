// Janela do produto: galeria, opções, quantidade e botões de pedido.

import { CONFIG } from "../config.js";
import { esc, formatarPreco } from "../comum/formato.js";
import { rotuloVariacao, precoDe } from "../comum/produto.js";
import { toast } from "../comum/toast.js";
import { ICONE_WHATSAPP } from "../comum/icones.js";
import { estado } from "./estado.js";
import { opcoesDoProduto, fotosDe, rotuloOpcoes, htmlFoto, htmlPreco } from "./regras.js";
import { adicionarNaSacola } from "./sacola.js";
import { htmlOpcaoPresente, montarMensagem, enviarWhatsApp } from "./pedido.js";

const janela = document.getElementById("janela-produto");
const conteudoJanela = document.getElementById("conteudo-produto");

let produtoAberto = null;
let opcaoEscolhida = null;
let quantidade = 1;

export function abrirProduto(id) {
  const p = estado.produtos.find((x) => x.id === id);
  if (!p) return;
  produtoAberto = p;
  opcaoEscolhida = null;
  quantidade = 1;

  const opcoes = opcoesDoProduto(p);
  const disponiveis = opcoes.filter((v) => v.estoque > 0);
  if (disponiveis.length === 1) opcaoEscolhida = disponiveis[0];
  // sem opção para escolher, mas com uma variação (só guarda o estoque): usa ela
  else if (!opcoes.length && (p.variacoes || []).length === 1) opcaoEscolhida = p.variacoes[0];

  conteudoJanela.innerHTML = `
    <div class="produto-detalhe">
      <div class="galeria" id="detalhe-foto"></div>
      <div class="detalhe-info">
        <div class="card-categoria">${esc(p.categorias?.nome || "")}</div>
        <h2 id="detalhe-nome">${esc(p.nome)}</h2>
        <div class="detalhe-preco" id="detalhe-preco"></div>
        ${p.descricao ? `<p class="detalhe-descricao">${esc(p.descricao)}</p>` : ""}
        ${opcoes.length ? `
          <div>
            <div class="rotulo-pequeno">${esc(rotuloOpcoes(p, opcoes))}</div>
            <div class="opcoes" id="opcoes" style="margin-top:8px">
              ${opcoes.map((v) => `
                <button type="button" class="opcao ${opcaoEscolhida?.id === v.id ? "ativo" : ""}"
                  data-variacao="${v.id}" ${v.estoque > 0 ? "" : 'disabled title="Esgotado"'}>
                  ${esc(rotuloVariacao(v))}
                </button>`).join("")}
            </div>
          </div>` : ""}
        <div class="estoque-info" id="estoque-info"></div>
        <div class="linha-quantidade">
          <span class="rotulo-pequeno">Quantidade</span>
          <div class="seletor-qtd">
            <button type="button" data-qtd="-1" aria-label="Diminuir">−</button>
            <span id="qtd-valor">1</span>
            <button type="button" data-qtd="1" aria-label="Aumentar">+</button>
          </div>
        </div>
        <div class="acoes">
          <button type="button" class="botao botao-principal" id="botao-adicionar">Adicionar à sacola</button>
          ${CONFIG.whatsapp ? htmlOpcaoPresente("presente-produto") : ""}
          ${CONFIG.whatsapp ? `<button type="button" class="botao botao-contorno" id="botao-pedir-direto">${ICONE_WHATSAPP} Pedir só este pelo WhatsApp</button>` : ""}
        </div>
      </div>
    </div>`;

  atualizarDetalhe();
  if (!janela.open) janela.showModal();
  history.replaceState(null, "", `#produto-${p.id}`);
}

function renderizarGaleria(fotos, nome) {
  const el = document.getElementById("detalhe-foto");
  if (fotos.length <= 1) {
    el.innerHTML = `<div class="card-foto">${htmlFoto(fotos[0], nome)}</div>`;
    return;
  }
  el.innerHTML = `
    <div class="galeria-trilho" tabindex="0" aria-label="Fotos do produto">
      ${fotos.map((f, i) => `<img src="${esc(f)}" alt="${esc(nome)} — foto ${i + 1}" ${i ? 'loading="lazy"' : ""}>`).join("")}
    </div>
    <div class="galeria-pontos">
      ${fotos.map((f, i) => `<button type="button" class="${i ? "" : "ativo"}" data-foto="${i}" aria-label="Foto ${i + 1}">
        <img src="${esc(f)}" alt="" loading="lazy"></button>`).join("")}
    </div>`;
  const trilho = el.querySelector(".galeria-trilho");
  trilho.addEventListener("scroll", () => {
    const i = Math.round(trilho.scrollLeft / trilho.clientWidth);
    el.querySelectorAll("[data-foto]").forEach((b, j) => b.classList.toggle("ativo", i === j));
  }, { passive: true });
}

function limiteQuantidade() {
  if (opcaoEscolhida) return opcaoEscolhida.estoque;
  return (produtoAberto.variacoes || []).length === 0 ? 99 : 0;
}

function atualizarDetalhe() {
  const p = produtoAberto;
  const opcoes = opcoesDoProduto(p);
  const precisaEscolher = opcoes.length > 0 && !opcaoEscolhida;

  // foto e preço acompanham a opção escolhida
  renderizarGaleria(fotosDe(p, opcaoEscolhida), p.nome);
  document.getElementById("detalhe-preco").innerHTML = opcaoEscolhida
    ? formatarPreco(precoDe(p, opcaoEscolhida))
    : htmlPreco(p);

  const limite = limiteQuantidade();
  quantidade = Math.max(1, Math.min(quantidade, limite || 1));
  document.getElementById("qtd-valor").textContent = quantidade;

  const info = document.getElementById("estoque-info");
  if (precisaEscolher) info.textContent = "Escolha uma opção acima.";
  else if (opcaoEscolhida && opcaoEscolhida.estoque <= 2) info.textContent =
    opcaoEscolhida.estoque === 1 ? "Última unidade!" : "Últimas unidades!";
  else info.textContent = "";

  document.getElementById("botao-adicionar").disabled = precisaEscolher;
  const direto = document.getElementById("botao-pedir-direto");
  if (direto) direto.disabled = precisaEscolher;
}

// link direto para um produto: site/#produto-12
export function abrirProdutoDoLink() {
  const m = location.hash.match(/^#produto-(\d+)$/);
  if (m) abrirProduto(Number(m[1]));
}

export function configurarJanelaProduto() {
  conteudoJanela.addEventListener("click", (e) => {
    const opcao = e.target.closest("[data-variacao]");
    if (opcao && !opcao.disabled) {
      opcaoEscolhida = produtoAberto.variacoes.find((v) => v.id === Number(opcao.dataset.variacao));
      document.querySelectorAll("#opcoes .opcao").forEach((b) => b.classList.toggle("ativo", b === opcao));
      atualizarDetalhe();
      return;
    }

    const pontoFoto = e.target.closest("[data-foto]");
    if (pontoFoto) {
      const trilho = document.querySelector("#detalhe-foto .galeria-trilho");
      trilho.scrollTo({ left: trilho.clientWidth * Number(pontoFoto.dataset.foto), behavior: "smooth" });
      return;
    }

    const botaoQtd = e.target.closest("[data-qtd]");
    if (botaoQtd) {
      const limite = limiteQuantidade();
      quantidade = Math.max(1, Math.min(quantidade + Number(botaoQtd.dataset.qtd), limite || 1));
      document.getElementById("qtd-valor").textContent = quantidade;
      if (Number(botaoQtd.dataset.qtd) > 0 && quantidade === limite && limite < 99) {
        toast(limite === 1 ? "Só temos 1 unidade desta opção." : `Só temos ${limite} unidades desta opção.`);
      }
      return;
    }

    if (e.target.closest("#botao-adicionar")) {
      adicionarNaSacola(produtoAberto, opcaoEscolhida, quantidade);
      janela.close();
      return;
    }

    if (e.target.closest("#botao-pedir-direto")) {
      const itens = [{ produto: produtoAberto, variacao: opcaoEscolhida, qtd: quantidade }];
      enviarWhatsApp(montarMensagem(itens));
    }
  });

  janela.addEventListener("click", (e) => {
    if (e.target === janela || e.target.closest("[data-fechar]")) janela.close();
  });
  janela.addEventListener("close", () => {
    history.replaceState(null, "", location.pathname + location.search);
  });
}
