// Página do produto (produto.html?id=N), no visual novo: fotos grandes à esquerda,
// nome, opções e compra à direita; "Combina com você" embaixo.
// A sacola é a mesma do catálogo (localStorage); clicar na sacola leva ao catálogo,
// onde ela abre (catalogo.html#sacola) com o frete e o pagamento.

import { CONFIG } from "../config.js";
import { siteConfigurado } from "../api/cliente.js";
import { listarCategorias, listarProdutosDaLoja } from "../api/catalogo.js";
import { esc, formatarPreco } from "../comum/formato.js";
import { rotuloVariacao, precoDe } from "../comum/produto.js";
import { toast } from "../comum/toast.js";
import { opcoesDoProduto, fotosDe, rotuloOpcoes, temEstoque } from "../loja/regras.js";
import { lerSacola, gravarSacola, somarNaSacola } from "../loja/sacola-guardada.js";
import { atualizarContador, configurarMenu, montarMenuERodape } from "../novo/cabecalho.js";
import { cartaoProduto } from "../novo/cartao.js";
import { montarMensagem, enviarWhatsApp, htmlOpcaoPresente, definirPresente } from "../loja/pedido.js";

const principal = document.getElementById("produto");
const caminho = document.getElementById("caminho");
const barra = document.getElementById("barra-comprar");

let produto = null;
let escolhida = null;       // variação escolhida
let categorias = [];
let todos = [];

// ---------- Produto ----------

const precoAtual = () => (escolhida ? precoDe(produto, escolhida) : null);

// "R$ 39,90" ou "a partir de R$ 29,90"
function textoPreco() {
  if (escolhida) return formatarPreco(precoDe(produto, escolhida));
  const vs = (produto.variacoes || []).filter((v) => v.estoque > 0);
  const precos = vs.length ? vs.map((v) => precoDe(produto, v)) : [Number(produto.preco)];
  const min = Math.min(...precos), max = Math.max(...precos);
  return min === max ? formatarPreco(min) : `a partir de ${formatarPreco(min)}`;
}

function htmlGaleria() {
  const fotos = fotosDe(produto, escolhida);
  if (!fotos.length) {
    return `<div class="pp-foto-principal pp-sem-foto" aria-hidden="true">${esc(produto.nome.charAt(0))}</div>`;
  }
  const [primeira, ...outras] = fotos;
  return `
    <div class="pp-galeria-trilho" tabindex="0" aria-label="Fotos do produto (deslize para o lado)">
      <img class="pp-foto-principal" src="${esc(primeira)}" alt="${esc(produto.nome)}">
      ${outras.map((f, i) => `<img class="pp-foto-extra" src="${esc(f)}" alt="${esc(produto.nome)} — foto ${i + 2}" loading="lazy">`).join("")}
    </div>
    ${fotos.length > 1 ? `<div class="pp-tracinhos" aria-hidden="true">${fotos.map((_, i) => `<span class="${i ? "" : "ativo"}"></span>`).join("")}</div>` : ""}`;
}

function htmlOpcoes() {
  const opcoes = opcoesDoProduto(produto);
  if (!opcoes.length) return "";
  const esgotadas = opcoes.filter((v) => !(v.estoque > 0));
  const titulo = rotuloOpcoes(produto, opcoes);
  return `
    <div class="pp-opcoes-bloco">
      <p class="pp-opcoes-titulo">${opcoes.length > 1
        ? `Este produto existe em ${opcoes.length} opções`
        : esc(titulo)}${escolhida ? `: <strong>${esc(rotuloVariacao(escolhida))}</strong>` : ""}</p>
      <div class="pp-opcoes" role="radiogroup" aria-label="${esc(titulo)}">
        ${opcoes.map((v) => {
          const marcada = escolhida?.id === v.id;
          const esgotada = !(v.estoque > 0);
          return `<button type="button" class="pp-opcao" role="radio" aria-checked="${marcada}" data-variacao="${v.id}"
            ${esgotada ? 'disabled aria-label="' + esc(rotuloVariacao(v)) + ' (esgotado)"' : ""}>${esc(rotuloVariacao(v))}</button>`;
        }).join("")}
      </div>
      ${esgotadas.length ? `<span class="pp-cinza">${esgotadas.map((v) => esc(rotuloVariacao(v))).join(", ")} esgotado${esgotadas.length > 1 ? "s" : ""}</span>` : ""}
      ${escolhida && escolhida.estoque <= 2 ? `<span class="pp-ultimas">${escolhida.estoque === 1 ? "Última unidade" : "Últimas unidades"}</span>` : ""}
    </div>`;
}

function htmlAbas() {
  const descricao = produto.descricao
    ? esc(produto.descricao)
    : "Fale com a gente pelo WhatsApp para saber mais sobre este produto.";
  const entrega = "Goiânia e Aparecida de Goiânia: entrega no mesmo dia para pedidos até 16h, com o frete combinado pelo WhatsApp.\n\n" +
    "Outras cidades: Correios (PAC ou SEDEX), com o frete calculado na sacola pelo CEP.";
  return `
    <div class="pp-abas">
      <div class="pp-abas-botoes" role="tablist">
        <button type="button" role="tab" id="aba-descricao" aria-controls="painel-descricao" aria-selected="true">Descrição</button>
        <button type="button" role="tab" id="aba-entrega" aria-controls="painel-entrega" aria-selected="false" tabindex="-1">Entrega</button>
      </div>
      <div class="pp-aba-painel" role="tabpanel" id="painel-descricao" aria-labelledby="aba-descricao">
        <h3 class="pp-aba-titulo">Descrição</h3><p>${descricao}</p>
      </div>
      <div class="pp-aba-painel" role="tabpanel" id="painel-entrega" aria-labelledby="aba-entrega" hidden>
        <h3 class="pp-aba-titulo">Entrega</h3><p>${esc(entrega)}</p>
      </div>
    </div>`;
}

function precisaEscolher() {
  return opcoesDoProduto(produto).length > 0 && !escolhida;
}

function renderizarProduto() {
  const categoria = categorias.find((c) => c.id === produto.categoria_id);
  principal.innerHTML = `
    <div class="pp-galeria" id="galeria">${htmlGaleria()}</div>
    <div class="pp-compra">
      <div class="pp-cabeca">
        <h1>${esc(produto.nome)}</h1>
        ${categoria ? `<p class="pp-subtitulo">${esc(categoria.nome)}</p>` : ""}
        <p class="pp-preco" id="preco">${textoPreco()}</p>
      </div>
      <div id="opcoes">${htmlOpcoes()}</div>
      <div class="pp-botoes">
        <button type="button" class="pp-botao-sacola" data-adicionar><span>Adicionar à sacola</span><span data-preco-botao></span></button>
        ${CONFIG.whatsapp ? '<button type="button" class="pp-botao-contorno" id="pedir-whatsapp">Pedir pelo WhatsApp</button>' : ""}
        <p class="pp-adicionado" id="adicionado" hidden>Na sacola! <a href="catalogo.html#sacola">Ver sacola e pagar →</a></p>
      </div>
      ${htmlOpcaoPresente("presente-produto")}
      <div class="pp-infos">
        <span>Pagamento por Pix ou cartão</span>
        <span>Frete calculado na sacola pelo CEP</span>
      </div>
      ${htmlAbas()}
    </div>`;
  atualizarBotoes();
  ligarGaleria();
}

function atualizarBotoes() {
  const falta = precisaEscolher();
  const preco = precoAtual();
  document.querySelectorAll("[data-adicionar]").forEach((b) => {
    b.disabled = falta;
    b.querySelector("span").textContent = falta ? "Escolha uma opção" : "Adicionar à sacola";
    b.querySelector("[data-preco-botao]").textContent = preco !== null || !opcoesDoProduto(produto).length
      ? formatarPreco(preco ?? Number(produto.preco)) : "";
  });
  const whats = document.getElementById("pedir-whatsapp");
  if (whats) whats.disabled = falta;
}

// celular: tracinhos acompanham a foto que está na tela
function ligarGaleria() {
  const trilho = document.querySelector(".pp-galeria-trilho");
  const tracos = document.querySelectorAll(".pp-tracinhos span");
  if (!trilho || !tracos.length) return;
  trilho.addEventListener("scroll", () => {
    const i = Math.round(trilho.scrollLeft / trilho.clientWidth);
    tracos.forEach((t, j) => t.classList.toggle("ativo", i === j));
  }, { passive: true });
}

function escolherOpcao(id) {
  escolhida = produto.variacoes.find((v) => v.id === id) || null;
  document.getElementById("opcoes").innerHTML = htmlOpcoes();
  document.getElementById("preco").textContent = textoPreco();
  // a foto da opção (se tiver) vem primeiro
  document.getElementById("galeria").innerHTML = htmlGaleria();
  ligarGaleria();
  atualizarBotoes();
  document.querySelector(`[data-variacao="${id}"]`)?.focus();
}

function adicionar() {
  if (precisaEscolher()) { toast("Escolha uma opção primeiro.", "erro"); return; }
  const sacola = lerSacola();
  const { limitado, limite } = somarNaSacola(sacola, produto, escolhida, 1);
  gravarSacola(sacola);
  atualizarContador();
  toast(limitado ? `Você já tem as ${limite} unidades desta opção na sacola.` : "Adicionado à sacola.");
  document.getElementById("adicionado").hidden = false;
}

// ---------- Combina com você ----------

function renderizarRelacionados() {
  const outros = todos.filter((p) => p.id !== produto.id);
  const mesma = outros.filter((p) => p.categoria_id === produto.categoria_id);
  const resto = outros.filter((p) => p.categoria_id !== produto.categoria_id);
  const escolhidos = [...mesma, ...resto].slice(0, 4);
  if (!escolhidos.length) return;
  document.getElementById("grade-relacionados").innerHTML = escolhidos.map(cartaoProduto).join("");
  document.getElementById("relacionados").hidden = false;
}

// ---------- Início ----------

function mostrarErro(texto) {
  principal.innerHTML = `<div class="pp-aviso"><p>${texto}</p><a class="pp-botao-contorno" href="catalogo.html#catalogo">Ver o catálogo</a></div>`;
}

async function iniciar() {
  atualizarContador();
  configurarMenu();
  if (!siteConfigurado) { mostrarErro("O site ainda não foi configurado."); return; }

  const id = Number(new URLSearchParams(location.search).get("id"));
  try {
    [categorias, todos] = await Promise.all([listarCategorias(), listarProdutosDaLoja()]);
  } catch (erro) {
    console.error(erro);
    mostrarErro("Não foi possível carregar o produto agora. Tente de novo em instantes.");
    return;
  }
  // mesma regra da vitrine: só aparece o que tem preço e estoque
  todos = todos.filter((p) => Number(p.preco) > 0 && temEstoque(p));
  montarMenuERodape(categorias, todos);

  produto = todos.find((p) => p.id === id);
  if (!produto) {
    document.title = "Produto indisponível — Zeliê";
    mostrarErro("Este produto não está disponível no momento.");
    return;
  }

  const opcoes = opcoesDoProduto(produto);
  const disponiveis = opcoes.filter((v) => v.estoque > 0);
  if (disponiveis.length === 1) escolhida = disponiveis[0];
  // sem opção para escolher, mas com uma variação (só guarda o estoque): usa ela
  else if (!opcoes.length && (produto.variacoes || []).length === 1) escolhida = produto.variacoes[0];

  document.title = `${produto.nome} — Zeliê`;
  const categoria = categorias.find((c) => c.id === produto.categoria_id);
  caminho.innerHTML = `<a href="./">Início</a><span aria-hidden="true">/</span>
    ${categoria ? `<a href="catalogo.html?categoria=${categoria.id}#catalogo">${esc(categoria.nome)}</a><span aria-hidden="true">/</span>` : ""}
    <span aria-current="page">${esc(produto.nome)}</span>`;

  renderizarProduto();
  renderizarRelacionados();
  barra.hidden = false;
}

// ---------- Eventos ----------

document.addEventListener("click", (e) => {
  const opcao = e.target.closest("[data-variacao]");
  if (opcao && !opcao.disabled) { escolherOpcao(Number(opcao.dataset.variacao)); return; }

  if (e.target.closest("[data-adicionar]")) { adicionar(); return; }

  if (e.target.closest("#pedir-whatsapp") && !precisaEscolher()) {
    enviarWhatsApp(montarMensagem([{ produto, variacao: escolhida, qtd: 1 }]));
    return;
  }

  const aba = e.target.closest('[role="tab"]');
  if (aba) {
    document.querySelectorAll('.pp-abas [role="tab"]').forEach((b) => {
      const ativa = b === aba;
      b.setAttribute("aria-selected", String(ativa));
      b.tabIndex = ativa ? 0 : -1;
      document.getElementById(b.getAttribute("aria-controls")).hidden = !ativa;
    });
  }
});

// embalagem para presente: lembrada no navegador (a vitrine e a mensagem usam a mesma escolha)
document.addEventListener("change", (e) => {
  if (!e.target.matches("[data-presente]")) return;
  definirPresente(e.target.checked);
});


iniciar();
