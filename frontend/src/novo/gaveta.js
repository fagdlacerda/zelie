// Sacola pequena: gaveta do lado direito que abre em qualquer página da loja,
// com os produtos, quantidade, remover e o botão que leva à compra (pagamento.html).

import { formatarPreco } from "../comum/formato.js";
import { cliqueNosItens, definirProdutos, htmlItens, itensDaSacola, recarregarSacola, sacolaPronta, totalDosProdutos } from "../loja/sacola.js";

let janela = null;
const $ = (seletor) => janela.querySelector(seletor);

function criar() {
  janela = document.createElement("dialog");
  janela.id = "janela-sacola";
  janela.className = "sc-gaveta";
  janela.setAttribute("aria-labelledby", "titulo-sacola");
  janela.innerHTML = `
    <div class="sc-gaveta-corpo">
      <div class="sc-topo">
        <h2 id="titulo-sacola">Sua sacola</h2>
        <button type="button" class="pp-icone" aria-label="Fechar" data-fechar>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>
        </button>
      </div>
      <div class="sc-lista" data-lista></div>
      <div class="sc-rodape" data-rodape hidden>
        <div class="sc-soma"><span>Total dos produtos</span><strong data-total></strong></div>
        <a class="sc-botao" href="pagamento.html">Continuar para a compra</a>
        <button type="button" class="sc-link" data-fechar>Continuar escolhendo</button>
      </div>
    </div>`;
  document.body.append(janela);

  janela.addEventListener("click", (e) => {
    if (e.target === janela || e.target.closest("[data-fechar]")) { janela.close(); return; }
    if (cliqueNosItens(e, $("[data-lista]"), desenhar) && !janela.contains(document.activeElement)) $("[data-fechar]").focus();
  });
}

function desenhar() {
  const itens = itensDaSacola();
  $("[data-rodape]").hidden = !itens.length;
  if (!sacolaPronta()) { $("[data-lista]").innerHTML = `<p class="sc-vazia">Carregando…</p>`; return; }
  $("[data-lista]").innerHTML = itens.length ? htmlItens(itens) : `
    <div class="sc-vazia">
      <p>Sua sacola está vazia.</p>
      <a class="pp-botao-contorno" href="catalogo.html">Ver os produtos</a>
    </div>`;
  $("[data-total]").textContent = formatarPreco(totalDosProdutos(itens));
}

export function abrirGaveta() {
  recarregarSacola();   // pode ter mudado em outra página ou aba
  desenhar();
  if (!janela.open) janela.showModal();
}

export function configurarGaveta() {
  criar();
  document.querySelectorAll("[data-abrir-sacola]").forEach((b) =>
    b.addEventListener("click", (e) => { e.preventDefault(); abrirGaveta(); }));
}

// Chamado quando a página termina de carregar o catálogo.
export function produtosDaGaveta(lista) {
  definirProdutos(lista);
  recarregarSacola();
  if (janela.open) desenhar();
  // links antigos (catalogo.html#sacola) abrem a gaveta
  if (location.hash === "#sacola") {
    history.replaceState(history.state, "", location.pathname + location.search);
    abrirGaveta();
  }
}
