// Pedidos pagos pelo site (painel). Leitura: admin e visualizador; alteração: só admin
// (regras do banco, 06_pedidos.sql). O pagamento em si é confirmado pelo servidor.

import { db, verificar } from "./cliente.js";

export const STATUS_PEDIDO = {
  aguardando_pagamento: "Aguardando pagamento",
  pago: "Pago — separar e enviar",
  pago_sem_estoque: "Pago SEM estoque",
  enviado: "Enviado",
  entregue: "Entregue",
  cancelado: "Cancelado",
  expirado: "Expirado",
};

// statuses: lista de status (vazio = todos)
export async function listarPedidos(statuses = []) {
  let consulta = db.from("pedidos")
    .select(`id, codigo, criado_em, status, nome, whatsapp, aceita_novidades, entrega, cep, endereco,
             cidade, uf, frete_servico, frete_prazo_dias, presente, embrulhos, embrulho_total, embrulho, cupom, desconto, subtotal, frete, total,
             pago_em, valor_pago, metodo_pagamento, parcelas, recibo_url, venda_id, observacao_loja,
             pedido_itens(id, descricao, quantidade, preco_unitario)`)
    .order("criado_em", { ascending: false })
    .limit(300);
  if (statuses.length) consulta = consulta.in("status", statuses);
  return verificar(await consulta);
}

// Quantos pedidos pagos esperando envio (para o número na aba).
export async function contarPedidosParaEnviar() {
  const { count, error } = await db.from("pedidos")
    .select("id", { count: "exact", head: true })
    .in("status", ["pago", "pago_sem_estoque"]);
  if (error) throw error;
  return count ?? 0;
}

export async function mudarStatusPedido(id, status) {
  verificar(await db.from("pedidos").update({ status }).eq("id", id));
}
