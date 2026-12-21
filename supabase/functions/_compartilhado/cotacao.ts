// Partes da cotação usadas pelas Edge Functions "frete" e "criar-pedido":
// validar a sacola, buscar preço/peso/estoque no banco, buscar o CEP e cotar
// os Correios. Assim as duas funções calculam o frete exatamente igual.

import { createClient } from "npm:@supabase/supabase-js@2.119.2";
import {
  cepValido, ehEntregaLocal, entregaHoje, montarVolumes, type ItemFrete,
} from "./frete.ts";
import { ErroCliente } from "./http.ts";

// Lê com a chave pública (anon): só enxerga produtos visíveis, como a cliente.
const dbPublico = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
  auth: { persistSession: false },
});

export type ItemSacola = { p: number; v: number | null; q: number };

export type ItemDoBanco = ItemFrete & {
  produtoId: number;
  variacaoId: number | null;
  descricao: string; // "Pijama Floral (M / Rosa)"
};

export type OpcaoEntrega = {
  id: string;           // "local", "pac", "sedex"
  nome: string;
  preco: number;
  a_combinar?: boolean;
  prazo_dias: number;
  prazo: string;
};

export type Endereco = { cidade: string; uf: string; logradouro: string; bairro: string };

export function validarSacola(itens: unknown): ItemSacola[] {
  const inteiro = (x: unknown, min: number, max: number) =>
    Number.isInteger(x) && (x as number) >= min && (x as number) <= max;
  if (!Array.isArray(itens) || itens.length < 1 || itens.length > 30) throw new ErroCliente("Sacola inválida.");
  const vistos = new Set<string>();
  return itens.map((i) => {
    if (!i || !inteiro(i.p, 1, 2 ** 31) || !(i.v === null || inteiro(i.v, 1, 2 ** 31)) || !inteiro(i.q, 1, 99)) {
      throw new ErroCliente("Sacola inválida.");
    }
    const chave = `${i.p}:${i.v}`;
    if (vistos.has(chave)) throw new ErroCliente("Sacola inválida."); // mesmo item repetido
    vistos.add(chave);
    return { p: i.p, v: i.v, q: i.q };
  });
}

// Busca no banco o nome, o preço, o peso e o estoque de cada item da sacola.
export async function itensDoBanco(sacola: ItemSacola[]): Promise<ItemDoBanco[]> {
  const ids = [...new Set(sacola.map((i) => i.p))];
  const { data, error } = await dbPublico.from("produtos")
    .select("id, nome, preco, peso_g, categorias(peso_g, itens_por_caixa), variacoes(id, preco, estoque, tamanho, cor)")
    .in("id", ids);
  if (error) throw error;
  return sacola.map((item) => {
    const p = data.find((x) => x.id === item.p);
    if (!p) throw new ErroCliente("Algum produto da sacola não está mais disponível.");
    const variacoes = p.variacoes ?? [];
    // Produto com uma única variação (sem tamanho/cor, só guarda o estoque):
    // a loja não mostra opção, então a sacola vem sem ela. Usa essa variação.
    const v = item.v === null
      ? (variacoes.length === 1 ? variacoes[0] : null)
      : variacoes.find((x) => x.id === item.v);
    if (item.v !== null && !v) throw new ErroCliente("Alguma opção da sacola não está mais disponível.");
    if (item.v === null && variacoes.length > 1) throw new ErroCliente("Escolha a opção de cada produto.");
    if (v && v.estoque < item.q) {
      throw new ErroCliente(`"${p.nome}" não tem mais essa quantidade em estoque.`);
    }
    const preco = Number(v?.preco ?? p.preco);
    if (!(preco > 0)) throw new ErroCliente("Algum produto da sacola não está mais disponível.");
    const cat = Array.isArray(p.categorias) ? p.categorias[0] : p.categorias;
    const opcao = v ? [v.tamanho, v.cor].filter((x) => x && String(x).trim()).join(" / ") : "";
    return {
      produtoId: p.id,
      variacaoId: v?.id ?? null,
      descricao: opcao ? `${p.nome} (${opcao})` : p.nome,
      quantidade: item.q,
      pesoG: p.peso_g,
      pesoCategoriaG: cat?.peso_g ?? null,
      itensPorCaixa: cat?.itens_por_caixa ?? null,
      preco,
    };
  });
}

export async function buscarCep(cep: string): Promise<Endereco> {
  const resp = await fetch(`https://viacep.com.br/ws/${cep}/json/`, { signal: AbortSignal.timeout(8000) });
  if (!resp.ok) throw new Error(`ViaCEP respondeu ${resp.status}`);
  const d = await resp.json();
  if (d.erro) throw new ErroCliente("CEP não encontrado. Confira os números.");
  return {
    cidade: String(d.localidade ?? ""), uf: String(d.uf ?? ""),
    logradouro: String(d.logradouro ?? ""), bairro: String(d.bairro ?? ""),
  };
}

async function cotarCorreios(cepDestino: string, volumes: ReturnType<typeof montarVolumes>["volumes"]): Promise<OpcaoEntrega[]> {
  const token = Deno.env.get("MELHOR_ENVIO_TOKEN");
  if (!token) throw new ErroCliente("Envio pelos Correios ainda não está disponível. Fale com a loja pelo WhatsApp.", 503);
  // CEP de onde a loja envia: fica nos segredos por ser um endereço particular.
  const cepOrigem = (Deno.env.get("CEP_ORIGEM") ?? "").replace(/\D/g, "");
  if (!cepValido(cepOrigem)) throw new Error("Segredo CEP_ORIGEM vazio ou inválido.");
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
      from: { postal_code: cepOrigem },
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
      id: String(s.name).toLowerCase(), // "pac" / "sedex"
      nome: `${s.name} (Correios)`,
      preco: Number(s.custom_price),
      prazo_dias: Number(s.custom_delivery_time),
      prazo: `até ${s.custom_delivery_time} dias úteis`,
    }));
}

// Opções de entrega para o CEP e os itens (já conferidos no banco).
export async function opcoesDeEntrega(cep: string, endereco: Endereco, itens: ItemDoBanco[]) {
  const pacote = montarVolumes(itens);
  let opcoes: OpcaoEntrega[];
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
  return { caixas: pacote.caixas, peso_g: pacote.pesoTotalG, opcoes };
}
