import { test } from "node:test";
import assert from "node:assert/strict";
import { avisarTelegram, textoDoAviso } from "./telegram.ts";

const p = { id: 8, total: 231.8, entrega: "local", frete_servico: null, embrulhos: 2, pecas: 4 };

test("aviso: texto de cada resultado", () => {
  assert.equal(textoDoAviso("pago", p), "🛍️ Novo pedido nº 8 pago: R$ 231,80\n4 itens e 2 embrulhos para presente\nEntrega na região: combinar pelo WhatsApp\n\nVer no painel: https://lojazelie.com.br/admin.html");
  assert.match(textoDoAviso("pago", { ...p, entrega: "correios", frete_servico: "PAC", embrulhos: 0, pecas: 1 })!, /\n1 item\nEnvio pelos Correios \(PAC\)\n/);
  assert.match(textoDoAviso("pago_sem_estoque", p)!, /produto acabou/);
  assert.match(textoDoAviso("pagamento_repetido", p)!, /mais de uma vez/);
  assert.equal(textoDoAviso("ja_confirmado", p), null);
});

test("aviso: falha no Telegram não lança erro nem mostra o token", async () => {
  const fetchReal = globalThis.fetch, erroReal = console.error;
  const logs: string[] = [];
  console.error = (...a) => { logs.push(a.join(" ")); };
  try {
    globalThis.fetch = () => Promise.reject(new TypeError("falhou https://api.telegram.org/botSEGREDO/x"));
    assert.equal(await avisarTelegram("SEGREDO", "-1", "oi"), false);
    globalThis.fetch = () => Promise.resolve(new Response('{"description":"chat not found"}', { status: 400 }));
    assert.equal(await avisarTelegram("SEGREDO", "-1", "oi"), false);
    globalThis.fetch = () => Promise.resolve(new Response("{}"));
    assert.equal(await avisarTelegram("SEGREDO", "-1", "oi"), true);
  } finally { globalThis.fetch = fetchReal; console.error = erroReal; }
  assert.equal(logs.length, 2);
  assert.ok(!logs.join().includes("SEGREDO"));
});
