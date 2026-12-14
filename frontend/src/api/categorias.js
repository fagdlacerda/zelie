// Escrita de categorias.

import { db, verificar } from "./cliente.js";

export async function criarCategoria(nome) {
  verificar(await db.from("categorias").insert({ nome }));
}

// Lança erro com code "23503" se ainda houver produtos na categoria.
export async function excluirCategoria(id) {
  verificar(await db.from("categorias").delete().eq("id", id));
}
