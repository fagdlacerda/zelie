// Dados do painel, compartilhados entre as abas, e o recarregamento deles.

import { listarCategorias, listarProdutosDoPainel, listarCustos } from "../api/catalogo.js";
import { toast } from "../comum/toast.js";

export const dados = {
  categorias: [],
  produtos: [],
  custosProduto: new Map(),   // produto_id -> custo (padrão do produto)
  custosVariacao: new Map(),  // variacao_id -> custo (sobrepõe o do produto)
};

// Cada aba se inscreve aqui para se redesenhar quando os dados mudam.
const ouvintes = [];
export function aoAtualizarDados(callback) {
  ouvintes.push(callback);
}

export async function carregar() {
  try {
    const [categorias, produtos, custos] = await Promise.all([
      listarCategorias(), listarProdutosDoPainel(), listarCustos(),
    ]);
    dados.categorias = categorias;
    dados.produtos = produtos;
    dados.custosProduto = custos.porProduto;
    dados.custosVariacao = custos.porVariacao;
  } catch (erro) {
    console.error(erro);
    toast("Erro ao carregar. Rode o supabase/02_seguranca_e_funcoes.sql atualizado no Supabase.", "erro");
    return;
  }
  for (const callback of ouvintes) await callback();
}
