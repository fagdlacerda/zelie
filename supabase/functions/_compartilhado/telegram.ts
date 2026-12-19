// Aviso de pedido pago no Telegram das donas.
// Segredos: TELEGRAM_BOT_TOKEN e TELEGRAM_CHAT_ID (ferramentas/ligar_telegram.py grava os dois).
// Sem dados da cliente na mensagem (nome, telefone, endereço): isso fica só no painel.

const PAINEL = "https://lojazelie.com.br/admin.html";

export type PedidoDoAviso = {
  id: number; total: number; entrega: string; frete_servico: string | null;
  embrulhos: number; pecas: number;
};

// resultado = resposta de confirmar_pedido_pago. null = nada a avisar (ex.: "ja_confirmado").
export function textoDoAviso(resultado: string, p: PedidoDoAviso): string | null {
  const valor = `R$ ${p.total.toFixed(2).replace(".", ",")}`;
  const titulo = {
    pago: `🛍️ Novo pedido nº ${p.id} pago: ${valor}`,
    pago_sem_estoque: `⚠️ Pedido nº ${p.id} foi pago (${valor}), mas um produto acabou. Falem com a cliente para trocar ou devolver o dinheiro.`,
    pagamento_repetido: `⚠️ O pedido nº ${p.id} foi pago mais de uma vez. Confiram no app da InfinitePay se é preciso devolver.`,
  }[resultado];
  if (!titulo) return null;
  if (resultado === "pagamento_repetido") return titulo;
  const linhas = [
    `${p.pecas} ${p.pecas === 1 ? "item" : "itens"}` +
      (p.embrulhos > 0 ? ` e ${p.embrulhos} ${p.embrulhos === 1 ? "embrulho" : "embrulhos"} para presente` : ""),
    p.entrega === "local" ? "Entrega na região: combinar pelo WhatsApp" : `Envio pelos Correios${p.frete_servico ? ` (${p.frete_servico})` : ""}`,
  ];
  return [titulo, ...linhas, "", `Ver no painel: ${PAINEL}`].join("\n");
}

// Nunca lança erro: o aviso não pode atrapalhar o pagamento.
// O erro é registrado sem o endereço, porque o token faz parte dele.
export async function avisarTelegram(token: string, conversa: string, texto: string): Promise<boolean> {
  try {
    const resp = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: conversa, text: texto, link_preview_options: { is_disabled: true } }),
      signal: AbortSignal.timeout(8000),
    });
    if (resp.ok) return true;
    const r = await resp.json().catch(() => ({}));
    console.error(`Telegram recusou o aviso: ${resp.status} ${String(r.description ?? "").slice(0, 200)}`);
  } catch (e) {
    console.error(`Telegram fora do ar: ${e instanceof Error ? e.name : "erro"}`);
  }
  return false;
}
