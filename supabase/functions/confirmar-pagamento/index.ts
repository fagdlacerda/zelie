// Edge Function "confirmar-pagamento": recebe o aviso de pagamento e, se a
// InfinitePay confirmar, transforma o pedido em venda (baixa o estoque).
//
// Quem chama:
//   1. a InfinitePay (webhook), quando a cliente paga:
//      { invoice_slug, transaction_nsu, order_nsu, amount, paid_amount, capture_method, receipt_url, ... }
//   2. a página pedido.html do site, quando a cliente volta do pagamento
//      (reserva, se o webhook atrasar): { order_nsu, transaction_nsu, slug, receipt_url }
//   -> { status }  ("pago", "pago_sem_estoque", "aguardando_pagamento"...)
//
// O aviso NÃO é assinado (qualquer um poderia mandar um falso), então nada
// dele é confiável: o pagamento só vale se o POST /payment_check da InfinitePay
// responder paid: true E o valor (amount) for igual ao total do pedido.
//
// Publicar SEM exigir a chave do Supabase (a InfinitePay não manda):
//   npx supabase@latest functions deploy confirmar-pagamento --no-verify-jwt ...
//
// Segredos: INFINITEPAY_HANDLE (o mesmo da "criar-pedido"), ORIGENS_PERMITIDAS;
// opcionais: TELEGRAM_BOT_TOKEN e TELEGRAM_CHAT_ID (sem eles, só não há aviso).

import { createClient } from "npm:@supabase/supabase-js@2.119.2";
import { ErroCliente, cabecalhosCors, json, lerJson } from "../_compartilhado/http.ts";
import { centavos } from "../_compartilhado/pedido.ts";
import { avisarTelegram, textoDoAviso } from "../_compartilhado/telegram.ts";

// Do Supabase: deixa uma tarefa terminar depois que a resposta já foi enviada.
declare const EdgeRuntime: { waitUntil(p: Promise<unknown>): void };

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false },
});

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const IDENTIFICADOR = /^[A-Za-z0-9_.:-]{1,100}$/;
const PAGO = ["pago", "pago_sem_estoque", "enviado", "entregue"];

function texto(x: unknown): string {
  return typeof x === "string" || typeof x === "number" ? String(x).trim() : "";
}

// Recibo só se for um endereço https da própria InfinitePay.
function reciboSeguro(x: unknown): string | null {
  const r = texto(x);
  return /^https:\/\/[a-z0-9.-]*infinitepay\.io\/[^\s"'<>]{0,400}$/i.test(r) ? r : null;
}

async function consultarPagamento(corpo: Record<string, string>) {
  const resp = await fetch("https://api.checkout.infinitepay.io/payment_check", {
    method: "POST",
    headers: { "Content-Type": "application/json", "Accept": "application/json" },
    body: JSON.stringify(corpo),
    signal: AbortSignal.timeout(8000),
  });
  const t = await resp.text();
  if (!resp.ok) throw new Error(`payment_check respondeu ${resp.status}: ${t.slice(0, 300)}`);
  return JSON.parse(t) as {
    success?: boolean; paid?: boolean; amount?: number; paid_amount?: number;
    installments?: number; capture_method?: string;
  };
}

// Avisa as donas. Roda depois da resposta e engole qualquer erro.
async function avisarDonas(codigo: string, resultado: string) {
  try {
    const token = (Deno.env.get("TELEGRAM_BOT_TOKEN") ?? "").trim();
    const conversa = (Deno.env.get("TELEGRAM_CHAT_ID") ?? "").trim();
    if (!token || !conversa) return;
    const { data: p, error } = await db.from("pedidos")
      .select("id, total, entrega, frete_servico, embrulhos, pedido_itens(quantidade)").eq("codigo", codigo).single();
    if (error) throw error;
    const pecas = p.pedido_itens.reduce((s: number, i: { quantidade: number }) => s + i.quantidade, 0);
    const texto = textoDoAviso(resultado, { ...p, total: Number(p.total), pecas });
    if (texto) await avisarTelegram(token, conversa, texto);
  } catch (e) {
    console.error("Aviso não enviado:", e);
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cabecalhosCors(req) });
  if (req.method !== "POST") return json(req, { erro: "Use POST." }, 405);

  try {
    const aviso = await lerJson(req, 50_000) as Record<string, unknown>;
    const codigo = texto(aviso.order_nsu);
    const transacao = texto(aviso.transaction_nsu);
    const slug = texto(aviso.invoice_slug ?? aviso.slug);
    if (!UUID.test(codigo) || !IDENTIFICADOR.test(transacao) || !IDENTIFICADOR.test(slug)) {
      throw new ErroCliente("Aviso inválido.");
    }

    const { data: pedido, error } = await db.from("pedidos")
      .select("status, total, transacao_id").eq("codigo", codigo).maybeSingle();
    if (error) throw error;
    if (!pedido) throw new ErroCliente("Pedido não encontrado.", 404);
    // Já confirmado por esta mesma transação: responde rápido, sem consultar de novo.
    if (pedido.transacao_id === transacao) return json(req, { status: pedido.status });

    const handle = (Deno.env.get("INFINITEPAY_HANDLE") ?? "").trim().replace(/^\$/, "");
    if (!handle) throw new Error("Segredo INFINITEPAY_HANDLE vazio.");

    // A prova de verdade: perguntar à InfinitePay.
    const check = await consultarPagamento({ handle, order_nsu: codigo, transaction_nsu: transacao, slug });
    if (check.success !== true || check.paid !== true) {
      // Ainda não pago (ou dados que não batem). 409 faz a InfinitePay tentar de novo depois.
      return json(req, { status: PAGO.includes(pedido.status) ? pedido.status : "aguardando_pagamento" }, 409);
    }
    // amount = valor original do link (sem juros do parcelamento): tem de ser o total do pedido.
    if (Number(check.amount) !== centavos(Number(pedido.total))) {
      console.error(`Valor não bate: pedido ${codigo} total ${pedido.total}, InfinitePay amount ${check.amount}`);
      throw new ErroCliente("Valor não confere com o pedido.", 400);
    }

    const pagoCentavos = Number(check.paid_amount ?? check.amount);
    const { data: resultado, error: erroConfirma } = await db.rpc("confirmar_pedido_pago", {
      p_codigo: codigo,
      p_transacao: transacao,
      p_valor_pago: pagoCentavos / 100,
      p_metodo: texto(check.capture_method).slice(0, 30) || null,
      p_parcelas: Number.isInteger(check.installments) ? check.installments : null,
      p_recibo: reciboSeguro(aviso.receipt_url),
    });
    if (erroConfirma) throw erroConfirma;
    if (resultado === "pagamento_repetido") console.error(`Pedido ${codigo} pago de novo (transação ${transacao}).`);
    if (resultado === "pago_sem_estoque") console.error(`Pedido ${codigo} pago SEM estoque.`);

    // "ja_confirmado" não avisa de novo (webhook e pedido.html podem chegar juntos).
    if (resultado !== "ja_confirmado") EdgeRuntime.waitUntil(avisarDonas(codigo, resultado));

    const { data: final } = await db.from("pedidos").select("status").eq("codigo", codigo).single();
    return json(req, { status: final?.status ?? resultado });
  } catch (e) {
    if (e instanceof ErroCliente) return json(req, { erro: e.message }, e.status);
    console.error(e);
    // 500: a InfinitePay tenta de novo mais tarde.
    return json(req, { erro: "Não foi possível confirmar agora." }, 500);
  }
});
