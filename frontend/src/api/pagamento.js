// Pagamento pelo site: chama as Edge Functions (frete, criar-pedido,
// confirmar-pagamento) e a função status_pedido do banco.
// Todo preço é recalculado no servidor; aqui só vão ids e quantidades.

import { db, verificar } from "./cliente.js";

// Chama uma Edge Function e devolve o JSON; em erro, lança Error com a mensagem
// que a função mandou (ex.: "CEP não encontrado").
async function chamar(funcao, corpo) {
  if (!db) throw new Error("O site ainda não foi configurado.");
  const { data, error } = await db.functions.invoke(funcao, { body: corpo });
  if (!error) return data;
  let mensagem = "Não foi possível falar com a loja agora. Tente de novo em instantes.";
  try {
    const resposta = await error.context?.json?.();
    if (resposta?.erro) mensagem = resposta.erro;
    else if (resposta?.status) return resposta; // ex.: 409 "aguardando_pagamento"
  } catch { /* sem corpo JSON */ }
  throw new Error(mensagem);
}

// itens: [{ p, v, q }] -> { cidade, uf, logradouro, bairro, opcoes: [...] }
export function calcularFrete(cep, itens) {
  return chamar("frete", { cep, itens });
}

// -> { codigo, link, total, frete_a_combinar }
export function criarPedido(dados) {
  return chamar("criar-pedido", dados);
}

// Reserva para o webhook: a página do pedido avisa que a cliente voltou do pagamento.
export function confirmarPagamento({ order_nsu, transaction_nsu, slug, receipt_url }) {
  return chamar("confirmar-pagamento", { order_nsu, transaction_nsu, slug, receipt_url });
}

// -> { status, total, entrega, criado_em } ou null
export async function statusPedido(codigo) {
  if (!db) throw new Error("O site ainda não foi configurado.");
  const linhas = verificar(await db.rpc("status_pedido", { p_codigo: codigo }));
  return Array.isArray(linhas) ? linhas[0] ?? null : linhas;
}
