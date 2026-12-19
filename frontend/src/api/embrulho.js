// Ajuste do embrulho para presente (tabela embrulho_config, uma linha só):
// todos leem (a sacola mostra o preço); só admin altera, pelo painel.

import { db, verificar } from "./cliente.js";

// -> { ativo, preco, max_itens }
export async function lerEmbrulho() {
  const c = verificar(await db.from("embrulho_config").select("ativo, preco, max_itens").eq("id", 1).single());
  return { ...c, preco: Number(c.preco) };
}

// select: sem permissão o banco não altera nenhuma linha, e o single() vira erro
export async function salvarEmbrulho({ ativo, preco, max_itens }) {
  verificar(await db.from("embrulho_config").update({ ativo, preco, max_itens }).eq("id", 1).select("id").single());
}
