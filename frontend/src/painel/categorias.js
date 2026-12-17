// Aba Categorias: criar e excluir (só categorias sem produtos).

import { criarCategoria, excluirCategoria } from "../api/categorias.js";
import { esc } from "../comum/formato.js";
import { toast } from "../comum/toast.js";
import { dados, carregar, podeEditar } from "./estado.js";

const lista = document.getElementById("lista-categorias");

export function renderizarCategorias() {
  if (dados.categorias.length === 0) {
    lista.innerHTML = '<p class="vazio">Nenhuma categoria ainda.</p>';
    return;
  }
  lista.innerHTML = dados.categorias.map((c) => {
    const qtd = dados.produtos.filter((p) => p.categoria_id === c.id).length;
    return `
      <div class="item-admin" style="grid-template-columns: 1fr auto">
        <div>
          <h3>${esc(c.nome)}</h3>
          <div class="item-meta">${qtd} produto${qtd === 1 ? "" : "s"}</div>
        </div>
        <div class="item-acoes">${podeEditar() ? `
          <button class="botao botao-perigo botao-pequeno" type="button" data-excluir-categoria="${c.id}"
            ${qtd > 0 ? 'disabled title="Mova ou exclua os produtos desta categoria antes"' : ""}>Excluir</button>` : ""}
        </div>
      </div>`;
  }).join("");
}

async function aoCriar(e) {
  e.preventDefault();
  const input = document.getElementById("nova-categoria");
  const nome = input.value.trim();
  if (!nome) return;
  if (dados.categorias.some((c) => c.nome.toLowerCase() === nome.toLowerCase())) {
    toast("Essa categoria já existe.", "erro");
    return;
  }
  try {
    await criarCategoria(nome);
  } catch (erro) {
    toast(`Erro: ${erro.message}`, "erro");
    return;
  }
  input.value = "";
  toast(`Categoria "${nome}" criada.`);
  await carregar();
}

async function aoExcluir(e) {
  const botao = e.target.closest("[data-excluir-categoria]");
  if (!botao || botao.disabled) return;
  try {
    await excluirCategoria(Number(botao.dataset.excluirCategoria));
  } catch (erro) {
    toast(erro.code === "23503" ? "Ainda há produtos nessa categoria." : `Erro: ${erro.message}`, "erro");
    return;
  }
  toast("Categoria excluída.");
  await carregar();
}

export function configurarCategorias() {
  document.getElementById("form-categoria").addEventListener("submit", aoCriar);
  lista.addEventListener("click", aoExcluir);
}
