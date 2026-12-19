// Edge Function "criar-pedido": a cliente clica em "Pagar"; o servidor confere
// tudo pelo banco, grava o pedido e devolve o link de pagamento da InfinitePay.
//
//   POST {
//     "itens":   [{ "p": 12, "v": 40, "q": 2 }],
//     "cliente": { "nome": "Maria", "whatsapp": "(62) 99999-8888", "aceita_novidades": false },
//     "entrega": { "cep": "01310100", "servico": "pac", "numero": "100", "complemento": "",
//                  "rua": "", "bairro": "" },          // rua/bairro só se o CEP não trouxer
//     "embrulho": { "itens": [{ "p": 12, "v": 40, "q": 1 }], "modo": "junto|cada|jeito",
//                   "quantos": 2, "recado": "...", "preco": 8 },  // ou null (sem embrulho)
//     "cupom": "ZELIE10"             // ou null
//   }
//   -> { codigo, link, total, frete_a_combinar }
//
// Nada que vem do navegador é usado como preço: produtos, estoque e frete são
// recalculados aqui (as mesmas contas da função "frete"). O estoque só baixa
// quando o pagamento for confirmado (função "confirmar-pagamento").
//
// Segredos (Supabase > Edge Functions > Secrets), além dos da função "frete":
//   INFINITEPAY_HANDLE   InfiniteTag da loja, sem o "$" (sem ele, a função recusa)
// SUPABASE_URL, SUPABASE_ANON_KEY e SUPABASE_SERVICE_ROLE_KEY o Supabase já fornece.

import { createClient } from "npm:@supabase/supabase-js@2.119.2";
import { cepValido } from "../_compartilhado/frete.ts";
import { type ItemDoBanco, buscarCep, itensDoBanco, opcoesDeEntrega, validarSacola } from "../_compartilhado/cotacao.ts";
import { ErroCliente, cabecalhosCors, json, lerJson } from "../_compartilhado/http.ts";
import {
  DadoInvalido, VALOR_MINIMO, acharLink, calcularEmbrulho, centavos, enderecoEmTexto, itensInfinitePay, totais,
  validarEndereco, validarNome, validarWhatsapp,
} from "../_compartilhado/pedido.ts";

// Chave de serviço: grava nas tabelas de pedido (o anon não tem acesso nenhum a elas).
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const db = createClient(SUPABASE_URL, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false },
});

const API_INFINITEPAY = "https://api.checkout.infinitepay.io";
const MAX_PEDIDOS_ABERTOS = 5; // por WhatsApp, na última hora (evita encher o banco)

const origens = (Deno.env.get("ORIGENS_PERMITIDAS") ?? "").split(",").map((o) => o.trim()).filter(Boolean);

// Preço e regras do embrulho que as donas escolheram no painel. Só consulta se a cliente pediu.
async function configEmbrulho(pedido: unknown) {
  if (pedido === undefined || pedido === null) return null;
  const { data, error } = await db.from("embrulho_config").select("ativo, preco, max_itens").eq("id", 1).maybeSingle();
  if (error) throw error;
  return data && { ...data, preco: Number(data.preco) };
}

// Cupom: quem diz se vale e quanto desconta é a função do banco (a mesma que a sacola consulta).
// produtos = os que recebem o desconto (null = todos).
async function aplicarCupom(codigo: unknown, itens: ItemDoBanco[]) {
  if (codigo === undefined || codigo === null || codigo === "") return null;
  const { data, error } = await db.rpc("conferir_cupom_itens", {
    p_codigo: String(codigo).slice(0, 40),
    p_itens: itens.map((i) => ({ p: i.produtoId, valor: centavos(i.preco) * i.quantidade / 100 })),
  });
  if (error) throw error;
  const c = data[0];
  if (c.motivo) throw new DadoInvalido(c.motivo);
  return { codigo: c.codigo as string, desconto: Number(c.desconto), produtos: c.produtos as number[] | null };
}

// Para onde a cliente volta depois de pagar: o próprio site que chamou (se for permitido).
function enderecoDoSite(req: Request): string {
  const origem = req.headers.get("Origin") ?? "";
  return origens.includes(origem) ? origem : (origens[0] ?? "https://zelieloja.netlify.app");
}

async function criarLink(corpo: Record<string, unknown>): Promise<string> {
  const resp = await fetch(`${API_INFINITEPAY}/links`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Accept": "application/json" },
    body: JSON.stringify(corpo),
    signal: AbortSignal.timeout(15000),
  });
  const texto = await resp.text();
  if (!resp.ok) throw new Error(`InfinitePay respondeu ${resp.status}: ${texto.slice(0, 300)}`);
  let dados: unknown = null;
  try { dados = JSON.parse(texto); } catch { /* cai no erro abaixo */ }
  const link = acharLink(dados);
  if (!link) throw new Error(`InfinitePay sem link na resposta: ${texto.slice(0, 300)}`);
  return link;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cabecalhosCors(req) });
  if (req.method !== "POST") return json(req, { erro: "Use POST." }, 405);

  let pedidoId: number | null = null;
  try {
    // 1. Ler e conferir os dados da cliente
    const corpo = await lerJson(req) as {
      itens?: unknown; presente?: unknown; embrulho?: unknown; cupom?: unknown;
      cliente?: { nome?: unknown; whatsapp?: unknown; aceita_novidades?: unknown };
      entrega?: { cep?: unknown; servico?: unknown; numero?: unknown; complemento?: unknown; rua?: unknown; bairro?: unknown };
    };
    const cliente = corpo.cliente ?? {};
    const dadosEntrega = corpo.entrega ?? {};
    const nome = validarNome(cliente.nome);
    const whatsapp = validarWhatsapp(cliente.whatsapp);
    const aceitaNovidades = cliente.aceita_novidades === true; // só se marcou a caixinha
    const cep = String(dadosEntrega.cep ?? "").replace(/\D/g, "");
    if (!cepValido(cep)) throw new ErroCliente("Digite um CEP com 8 números.");
    const servico = String(dadosEntrega.servico ?? "");
    const sacola = validarSacola(corpo.itens);

    // 2. Recalcular tudo pelo banco e pelo CEP
    const [doCep, itens, config] = await Promise.all([buscarCep(cep), itensDoBanco(sacola), configEmbrulho(corpo.embrulho)]);
    const embrulho = calcularEmbrulho(corpo.embrulho, itens, config);
    // "presente: true" sozinho = página antiga ainda aberta no navegador (não cobrava)
    const presente = embrulho !== null || corpo.presente === true;
    const endereco = validarEndereco(dadosEntrega, doCep);
    const { opcoes } = await opcoesDeEntrega(cep, doCep, itens);
    const opcao = opcoes.find((o) => o.id === servico);
    if (!opcao) throw new ErroCliente("Escolha a forma de entrega de novo (o frete pode ter mudado).");
    const cupom = await aplicarCupom(corpo.cupom, itens);
    const valores = totais(itens, opcao.preco, embrulho?.total ?? 0, cupom?.desconto ?? 0);
    if (valores.total < VALOR_MINIMO) throw new ErroCliente("O valor mínimo para pagar pelo site é R$ 1,00.");

    // 3. Pagamento pelo site ligado?
    const handle = (Deno.env.get("INFINITEPAY_HANDLE") ?? "").trim().replace(/^\$/, "");
    if (!handle) {
      throw new ErroCliente("O pagamento pelo site ainda não está disponível. Finalize pelo WhatsApp.", 503);
    }

    // 4. Freio contra abuso: muitos pedidos abertos do mesmo WhatsApp
    const umaHoraAtras = new Date(Date.now() - 3600_000).toISOString();
    const { count, error: erroConta } = await db.from("pedidos")
      .select("id", { count: "exact", head: true })
      .eq("whatsapp", whatsapp).eq("status", "aguardando_pagamento").gte("criado_em", umaHoraAtras);
    if (erroConta) throw erroConta;
    if ((count ?? 0) >= MAX_PEDIDOS_ABERTOS) {
      throw new ErroCliente("Você já tem vários pedidos esperando pagamento. Fale com a loja pelo WhatsApp.", 429);
    }

    // 5. Gravar o pedido e os itens
    const { data: pedido, error: erroPedido } = await db.from("pedidos").insert({
      nome, whatsapp, aceita_novidades: aceitaNovidades,
      entrega: opcao.id === "local" ? "local" : "correios",
      cep, endereco: enderecoEmTexto(endereco), cidade: doCep.cidade, uf: doCep.uf,
      frete_servico: opcao.nome, frete_prazo_dias: opcao.prazo_dias, presente,
      // só grava as colunas do embrulho quando a cliente pediu
      ...(embrulho ? { embrulhos: embrulho.quantos, embrulho_total: embrulho.total, embrulho: embrulho.detalhe } : {}),
      ...(cupom ? { cupom: cupom.codigo, desconto: cupom.desconto, cupom_produtos: cupom.produtos } : {}),
      subtotal: valores.subtotal, frete: valores.frete, total: valores.total,
    }).select("id, codigo").single();
    if (erroPedido) throw erroPedido;
    pedidoId = pedido.id;

    const { error: erroItens } = await db.from("pedido_itens").insert(itens.map((i) => ({
      pedido_id: pedido.id, produto_id: i.produtoId, variacao_id: i.variacaoId,
      descricao: i.descricao, quantidade: i.quantidade, preco_unitario: i.preco,
    })));
    if (erroItens) throw erroItens;

    // 6. Criar o link na InfinitePay (order_nsu = código do pedido)
    const site = enderecoDoSite(req);
    const link = await criarLink({
      handle,
      order_nsu: pedido.codigo,
      items: itensInfinitePay(itens, valores.frete, opcao.nome, presente && !embrulho, embrulho, cupom),
      redirect_url: `${site}/pedido.html?c=${pedido.codigo}`,
      webhook_url: `${SUPABASE_URL}/functions/v1/confirmar-pagamento`,
      customer: { name: nome, phone_number: `+55${whatsapp}` },
      address: {
        cep, street: endereco.rua, number: endereco.numero, neighborhood: endereco.bairro,
        city: doCep.cidade, state: doCep.uf, ...(endereco.complemento ? { complement: endereco.complemento } : {}),
      },
    });

    const { error: erroLink } = await db.from("pedidos").update({ link_pagamento: link }).eq("id", pedido.id);
    if (erroLink) throw erroLink;

    return json(req, {
      codigo: pedido.codigo,
      link,
      total: valores.total,
      frete_a_combinar: opcao.a_combinar === true,
    });
  } catch (e) {
    // Pedido gravado mas sem link: fica cancelado (a cliente pode tentar de novo).
    if (pedidoId !== null) {
      await db.from("pedidos").update({ status: "cancelado", observacao_loja: "Falha ao criar o link de pagamento." })
        .eq("id", pedidoId).then(() => {}, () => {});
    }
    if (e instanceof DadoInvalido) return json(req, { erro: e.message }, 400);
    if (e instanceof ErroCliente) {
      console.warn(`Recusado (${e.status}): ${e.message}`);
      return json(req, { erro: e.message }, e.status);
    }
    console.error(e);
    return json(req, { erro: "Não foi possível criar o pedido agora. Tente de novo em instantes ou fale com a loja pelo WhatsApp." }, 502);
  }
});
