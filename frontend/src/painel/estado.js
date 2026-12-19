// Dados do painel, compartilhados entre as abas, e o recarregamento deles.

import { listarCategoriasDoPainel, listarProdutosDoPainel, listarCustos } from "../api/catalogo.js";
import { toast } from "../comum/toast.js";

export const dados = {
  categorias: [],
  produtos: [],
  custosProduto: new Map(),   // produto_id -> custo (padrão do produto)
  custosVariacao: new Map(),  // variacao_id -> custo (sobrepõe o do produto)
};

// Visualizador vê tudo, mas o painel não mostra nenhum botão de alterar.
// (A proteção de verdade é do banco: as regras de escrita exigem admin.)
let edicaoLiberada = false;
export function podeEditar() {
  return edicaoLiberada;
}
export function definirPapel(papel) {
  edicaoLiberada = papel === "admin";
  document.body.classList.toggle("somente-leitura", !edicaoLiberada);
}

// Cada aba se inscreve aqui para se redesenhar quando os dados mudam.
const ouvintes = [];
export function aoAtualizarDados(callback) {
  ouvintes.push(callback);
}

// Devolve false se não conseguiu buscar.
export async function carregar() {
  try {
    const [categorias, produtos, custos] = await Promise.all([
      listarCategoriasDoPainel(), listarProdutosDoPainel(), listarCustos(),
    ]);
    dados.categorias = categorias;
    dados.produtos = produtos;
    dados.custosProduto = custos.porProduto;
    dados.custosVariacao = custos.porVariacao;
  } catch (erro) {
    console.error(erro);
    toast("Erro ao carregar. Rode o supabase/02_seguranca_e_funcoes.sql atualizado no Supabase.", "erro");
    return false;
  }
  for (const callback of ouvintes) await callback();
  return true;
}
