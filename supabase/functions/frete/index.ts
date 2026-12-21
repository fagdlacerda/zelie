// Edge Function "frete": recebe o CEP e a sacola, devolve as opções de entrega.
//   POST { "cep": "01001000", "itens": [{ "p": 12, "v": 40, "q": 2 }] }
//   -> { cidade, uf, logradouro, bairro, caixas, opcoes: [{ id, nome, preco, prazo, a_combinar? }] }
//   Goiânia/Aparecida: uma opção "local" com preco 0 e a_combinar: true (frete pelo WhatsApp).
//
// Preço, peso e estoque vêm do banco (nunca do navegador); as contas ficam em
// _compartilhado/cotacao.ts, as mesmas usadas pela função "criar-pedido".
//
// Segredos (Supabase > Edge Functions > Secrets):
//   MELHOR_ENVIO_TOKEN       token da conta Melhor Envio
//   MELHOR_ENVIO_URL         https://sandbox.melhorenvio.com.br (teste) ou https://melhorenvio.com.br
//   MELHOR_ENVIO_USER_AGENT  "Zelie (email-de-contato@exemplo.com)" (exigido pelo Melhor Envio;
//                            sem acento: cabeçalho HTTP com acento pode dar erro)
//   CEP_ORIGEM               CEP de onde a loja envia (só números)
//   ORIGENS_PERMITIDAS       endereços do site que podem chamar esta função

import { cepValido } from "../_compartilhado/frete.ts";
import { buscarCep, itensDoBanco, opcoesDeEntrega, validarSacola } from "../_compartilhado/cotacao.ts";
import { ErroCliente, cabecalhosCors, json, lerJson } from "../_compartilhado/http.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cabecalhosCors(req) });
  if (req.method !== "POST") return json(req, { erro: "Use POST." }, 405);

  try {
    const corpo = await lerJson(req) as { cep?: unknown; itens?: unknown };
    const cep = String(corpo.cep ?? "").replace(/\D/g, "");
    if (!cepValido(cep)) throw new ErroCliente("Digite um CEP com 8 números.");
    const sacola = validarSacola(corpo.itens);

    const [endereco, itens] = await Promise.all([buscarCep(cep), itensDoBanco(sacola)]);
    const entrega = await opcoesDeEntrega(cep, endereco, itens);

    return json(req, { ...endereco, ...entrega });
  } catch (e) {
    if (e instanceof ErroCliente) {
      console.warn(`Recusado (${e.status}): ${e.message}`);
      return json(req, { erro: e.message }, e.status);
    }
    console.error(e);
    return json(req, { erro: "Não foi possível calcular o frete agora. Tente de novo em instantes." }, 502);
  }
});
