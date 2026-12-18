// Vendas: listar, registrar (baixa o estoque no banco) e cancelar (devolve o estoque).

import { db, verificar } from "./cliente.js";

export async function listarVendas(de, ate) {
  return verificar(await db.from("vendas")
    .select("id, data, canal, forma_pagamento, cliente, observacao, cancelada, venda_itens(id, produto_id, variacao_id, descricao, quantidade, preco_unitario, custo_unitario)")
    .gte("data", de).lte("data", ate)
    .order("data", { ascending: false }).order("id", { ascending: false }));
}

// itens: [{ produto_id, variacao_id, quantidade, preco_unitario }]
export async function registrarVenda({ itens, data, canal, formaPagamento, cliente, observacao }) {
  return verificar(await db.rpc("registrar_venda", {
    p_itens: itens,
    p_data: data,
    p_canal: canal,
    p_forma_pagamento: formaPagamento,
    p_cliente: cliente,
    p_observacao: observacao,
  }));
}

export async function cancelarVenda(id) {
  verificar(await db.rpc("cancelar_venda", { p_venda_id: id }));
}
