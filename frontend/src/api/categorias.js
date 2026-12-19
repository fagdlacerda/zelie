// Escrita de categorias.

import { db, verificar } from "./cliente.js";

export async function criarCategoria(nome) {
  verificar(await db.from("categorias").insert({ nome }));
}

// Lança erro com code "23503" se ainda houver produtos na categoria.
export async function excluirCategoria(id) {
  verificar(await db.from("categorias").delete().eq("id", id));
}

// Renomear, ou mudar peso padrão (g) / itens por caixa: { nome } ou { peso_g, itens_por_caixa }.
export async function alterarCategoria(id, campos) {
  verificar(await db.from("categorias").update(campos).eq("id", id));
}

// Ordem dos produtos na loja: ids na ordem escolhida ([] = volta ao automático).
export async function salvarOrdemDaCategoria(id, ids) {
  verificar(await db.rpc("salvar_ordem_categoria", { p_categoria_id: id, p_ids: ids }));
}
