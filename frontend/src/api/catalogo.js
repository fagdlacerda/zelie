// Leitura do catálogo: categorias, produtos e custos.

import { db, verificar } from "./cliente.js";

const CAMPOS_VARIACOES = "variacoes(id, tamanho, cor, estoque, preco, foto_url)";

export async function listarCategorias() {
  return verificar(await db.from("categorias").select("id, nome").order("nome"));
}

// Painel: também o peso padrão e quantos itens cabem numa caixa (frete).
export async function listarCategoriasDoPainel() {
  return verificar(await db.from("categorias").select("id, nome, peso_g, itens_por_caixa").order("nome"));
}

// Loja: só produtos visíveis, mais novos primeiro.
export async function listarProdutosDaLoja() {
  return verificar(await db.from("produtos")
    .select(`id, nome, preco, descricao, foto_url, fotos, categoria_id, rotulo_cor, posicao, categorias(nome), ${CAMPOS_VARIACOES}`)
    .eq("visivel", true)
    .order("id", { ascending: false }));
}

// Painel: todos os produtos (inclusive escondidos), em ordem alfabética.
export async function listarProdutosDoPainel() {
  return verificar(await db.from("produtos")
    .select(`id, nome, preco, descricao, foto_url, fotos, categoria_id, visivel, rotulo_cor, peso_g, posicao, marca, categorias(nome), ${CAMPOS_VARIACOES}`)
    .order("nome"));
}

// Custos (só admin consegue ler). Devolve mapas id -> custo.
export async function listarCustos() {
  const [porProduto, porVariacao] = await Promise.all([
    db.from("custos").select("produto_id, preco_custo").then(verificar),
    db.from("custos_variacoes").select("variacao_id, preco_custo").then(verificar),
  ]);
  return {
    porProduto: new Map(porProduto.map((c) => [c.produto_id, Number(c.preco_custo)])),
    porVariacao: new Map(porVariacao.map((c) => [c.variacao_id, Number(c.preco_custo)])),
  };
}
