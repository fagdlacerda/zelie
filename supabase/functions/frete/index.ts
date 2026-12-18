// Edge Function "frete": recebe o CEP e a sacola, devolve as opções de entrega.
//   POST { "cep": "01001000", "itens": [{ "p": 12, "v": 40, "q": 2 }] }
//   -> { cidade, uf, logradouro, bairro, caixas, opcoes: [{ id, nome, preco, prazo, a_combinar? }] }
//   Goiânia/Aparecida: uma opção "local" com preco 0 e a_combinar: true (frete pelo WhatsApp).
//
// Preço, peso e estoque vêm do banco (nunca do navegador). Lê com a chave
// pública (anon), então só enxerga produtos visíveis na loja, como a cliente.
//
// Segredos (Supabase > Edge Functions > Secrets):
//   MELHOR_ENVIO_TOKEN       token da conta Melhor Envio
//   MELHOR_ENVIO_URL         https://sandbox.melhorenvio.com.br (teste) ou https://melhorenvio.com.br
//   MELHOR_ENVIO_USER_AGENT  "Zelie (email-de-contato@exemplo.com)" (exigido pelo Melhor Envio;
//                            sem acento: cabeçalho HTTP com acento pode dar erro)
//   ORIGENS_PERMITIDAS       endereços do site que podem chamar esta função

import { createClient } from "npm:@supabase/supabase-js@2.119.2";
import {
  CEP_ORIGEM, cepValido, ehEntregaLocal, entregaHoje, montarVolumes,
  type ItemFrete,
} from "../_compartilhado/frete.ts";
import { ErroCliente, cabecalhosCors, json, lerJson } from "../_compartilhado/http.ts";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
  auth: { persistSession: false },
});

type ItemSacola = { p: number; v: number | null; q: number };

function validarSacola(itens: unknown): ItemSacola[] {
  const inteiro = (x: unknown, min: number, max: number) => Number.isInteger(x) && (x as number) >= min && (x as number) <= max;
  if (!Array.isArray(itens) || itens.length < 1 || itens.length > 30) throw new ErroCliente("Sacola inválida.");
  return itens.map((i) => {
    if (!i || !inteiro(i.p, 1, 2 ** 31) || !(i.v === null || inteiro(i.v, 1, 2 ** 31)) || !inteiro(i.q, 1, 99)) {
      throw new ErroCliente("Sacola inválida.");
    }
    return { p: i.p, v: i.v, q: i.q };
  });
}

// Busca no banco o preço, o peso e o estoque de cada item da sacola.
async function itensDoBanco(sacola: ItemSacola[]): Promise<ItemFrete[]> {
  const ids = [...new Set(sacola.map((i) => i.p))];
  const { data, error } = await db.from("produtos")
    .select("id, preco, peso_g, categorias(peso_g, itens_por_caixa), variacoes(id, preco, estoque)")
    .in("id", ids);
  if (error) throw error;
  return sacola.map((item) => {
    const p = data.find((x) => x.id === item.p);
    if (!p) throw new ErroCliente("Algum produto da sacola não está mais disponível.");
    const variacoes = p.variacoes ?? [];
    const v = item.v === null ? null : variacoes.find((x) => x.id === item.v);
    if (item.v !== null && !v) throw new ErroCliente("Alguma opção da sacola não está mais disponível.");
    if (item.v === null && variacoes.length > 0) throw new ErroCliente("Escolha a opção de cada produto.");
    if (v && v.estoque < item.q) throw new ErroCliente("Algum item da sacola não tem mais essa quantidade em estoque.");
    const cat = Array.isArray(p.categorias) ? p.categorias[0] : p.categorias;
    return {
      quantidade: item.q,
      pesoG: p.peso_g,
      pesoCategoriaG: cat?.peso_g ?? null,
      itensPorCaixa: cat?.itens_por_caixa ?? null,
      preco: Number(v?.preco ?? p.preco),
    };
  });
}

async function buscarCep(cep: string) {
  const resp = await fetch(`https://viacep.com.br/ws/${cep}/json/`, { signal: AbortSignal.timeout(8000) });
  if (!resp.ok) throw new Error(`ViaCEP respondeu ${resp.status}`);
  const d = await resp.json();
  if (d.erro) throw new ErroCliente("CEP não encontrado. Confira os números.");
  return { cidade: String(d.localidade ?? ""), uf: String(d.uf ?? ""), logradouro: String(d.logradouro ?? ""), bairro: String(d.bairro ?? "") };
}

async function cotarCorreios(cepDestino: string, volumes: ReturnType<typeof montarVolumes>["volumes"]) {
  const token = Deno.env.get("MELHOR_ENVIO_TOKEN");
  if (!token) throw new ErroCliente("Envio pelos Correios ainda não está disponível. Fale com a loja pelo WhatsApp.", 503);
  // tolera espaço e barra no fim ("https://melhorenvio.com.br/ ")
  const base = (Deno.env.get("MELHOR_ENVIO_URL") ?? "https://sandbox.melhorenvio.com.br").trim().replace(/\/+$/, "");
  const resp = await fetch(`${base}/api/v2/me/shipment/calculate`, {
    method: "POST",
    headers: {
      "Accept": "application/json",
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
      "User-Agent": Deno.env.get("MELHOR_ENVIO_USER_AGENT") ?? "Zelie",
    },
    body: JSON.stringify({
      from: { postal_code: CEP_ORIGEM },
      to: { postal_code: cepDestino },
      volumes,
      options: { receipt: false, own_hand: false },
      services: "1,2", // 1 = PAC, 2 = SEDEX (Correios)
    }),
    signal: AbortSignal.timeout(10000),
  });
  if (!resp.ok) throw new Error(`Melhor Envio respondeu ${resp.status}: ${(await resp.text()).slice(0, 300)}`);
  if (!(resp.headers.get("Content-Type") ?? "").includes("json")) {
    throw new Error(`Melhor Envio não devolveu JSON (confira o segredo MELHOR_ENVIO_URL; usado: ${base})`);
  }
  const lista = await resp.json();
  // um serviço sozinho às vezes vem como objeto em vez de lista
  return (Array.isArray(lista) ? lista : [lista])
    .filter((s) => s && !s.error && s.custom_price)
    .map((s) => ({
      id: String(s.name).toLowerCase(),               // "pac" / "sedex"
      nome: `${s.name} (Correios)`,
      preco: Number(s.custom_price),
      prazo_dias: Number(s.custom_delivery_time),
      prazo: `até ${s.custom_delivery_time} dias úteis`,
    }));
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cabecalhosCors(req) });
  if (req.method !== "POST") return json(req, { erro: "Use POST." }, 405);

  try {
    const corpo = await lerJson(req) as { cep?: unknown; itens?: unknown };
    const cep = String(corpo.cep ?? "").replace(/\D/g, "");
    if (!cepValido(cep)) throw new ErroCliente("Digite um CEP com 8 números.");
    const sacola = validarSacola(corpo.itens);

    const [endereco, itens] = await Promise.all([buscarCep(cep), itensDoBanco(sacola)]);
    const pacote = montarVolumes(itens);

    let opcoes;
    if (ehEntregaLocal(endereco.cidade, endereco.uf)) {
      // Goiânia e Aparecida: a loja combina o valor da entrega pelo WhatsApp
      // (depende da distância). O pedido é pago sem o frete.
      const hoje = entregaHoje();
      opcoes = [{
        id: "local",
        nome: `Entrega em ${endereco.cidade}`,
        preco: 0,
        a_combinar: true,
        prazo_dias: hoje ? 0 : 1,
        prazo: hoje
          ? "frete a combinar pelo WhatsApp; pode chegar hoje (pedidos até 16h)"
          : "frete a combinar pelo WhatsApp; entrega a partir de amanhã",
      }];
    } else {
      opcoes = await cotarCorreios(cep, pacote.volumes);
      if (!opcoes.length) throw new ErroCliente("Os Correios não atendem esse CEP. Fale com a loja pelo WhatsApp.");
    }

    return json(req, { ...endereco, caixas: pacote.caixas, peso_g: pacote.pesoTotalG, opcoes });
  } catch (e) {
    if (e instanceof ErroCliente) return json(req, { erro: e.message }, e.status);
    console.error(e);
    return json(req, { erro: "Não foi possível calcular o frete agora. Tente de novo em instantes." }, 502);
  }
});
