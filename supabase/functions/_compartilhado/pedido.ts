// Regras do pedido (sem rede nem banco, para dar para testar).
// Usadas pela Edge Function "criar-pedido".

export class DadoInvalido extends Error {}

// Tira espaços repetidos e caracteres de controle.
function limpar(texto: unknown, max: number): string {
  return String(texto ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
}

export function validarNome(nome: unknown): string {
  const n = limpar(nome, 100);
  if (n.length < 2) throw new DadoInvalido("Digite seu nome.");
  return n;
}

// Aceita "(62) 99999-8888", "62999998888", "+55 62 99999-8888".
// Devolve só os dígitos com DDD, sem o 55: "62999998888".
export function validarWhatsapp(whatsapp: unknown): string {
  let d = String(whatsapp ?? "").replace(/\D/g, "");
  if ((d.length === 12 || d.length === 13) && d.startsWith("55")) d = d.slice(2);
  if (!/^[1-9][1-9][0-9]{8,9}$/.test(d)) throw new DadoInvalido("Digite um WhatsApp com DDD, só números.");
  return d;
}

export type EnderecoCliente = { rua: string; numero: string; complemento: string; bairro: string };

// A rua e o bairro vêm do CEP; se o CEP for da cidade toda (sem rua), a cliente digita.
export function validarEndereco(
  dados: { rua?: unknown; numero?: unknown; complemento?: unknown; bairro?: unknown },
  doCep: { logradouro: string; bairro: string },
): EnderecoCliente {
  const rua = limpar(doCep.logradouro || dados.rua, 120);
  const bairro = limpar(doCep.bairro || dados.bairro, 80);
  const numero = limpar(dados.numero, 20);
  const complemento = limpar(dados.complemento, 60);
  if (rua.length < 2) throw new DadoInvalido("Digite a rua.");
  if (bairro.length < 2) throw new DadoInvalido("Digite o bairro.");
  if (!numero) throw new DadoInvalido("Digite o número da casa (ou \"s/n\").");
  return { rua, numero, complemento, bairro };
}

// "Rua X, 123, apto 4 - Bairro" (cabe no limite de 300 da tabela)
export function enderecoEmTexto(e: EnderecoCliente): string {
  return `${e.rua}, ${e.numero}${e.complemento ? `, ${e.complemento}` : ""} - ${e.bairro}`.slice(0, 300);
}

export const centavos = (reais: number) => Math.round(reais * 100);

export type ItemPreco = { descricao: string; quantidade: number; preco: number };

// Soma em centavos (evita 0,1 + 0,2 = 0,30000000000000004) e volta para reais.
export function totais(itens: ItemPreco[], frete: number, embrulho = 0, desconto = 0) {
  const subtotalC = itens.reduce((s, i) => s + centavos(i.preco) * i.quantidade, 0);
  const freteC = centavos(frete);
  const totalC = subtotalC + freteC + centavos(embrulho) - centavos(desconto);
  return { subtotal: subtotalC / 100, frete: freteC / 100, total: totalC / 100, totalCentavos: totalC };
}

export const VALOR_MINIMO = 1; // R$ 1,00: mínimo da InfinitePay

// ---------- Embrulho para presente ----------

export type ConfigEmbrulho = { ativo: boolean; preco: number; max_itens: number };
export type ModoEmbrulho = "junto" | "cada" | "jeito";
export type Embrulho = {
  quantos: number;
  total: number;   // em reais
  detalhe: { modo: ModoEmbrulho; preco: number; recado: string; itens: { descricao: string; quantidade: number }[] };
};

// Quantos embrulhos serão cobrados:
//   junto = o mínimo em que tudo cabe; cada = um por unidade; jeito = o que a
//   cliente pediu, sem ficar abaixo do mínimo nem acima de um por unidade.
export function quantosEmbrulhos(unidades: number, modo: ModoEmbrulho, pedidos: number, maxItens: number): number {
  const minimo = Math.ceil(unidades / maxItens);
  if (modo === "cada") return unidades;
  if (modo === "jeito") return Math.min(unidades, Math.max(minimo, pedidos));
  return minimo;
}

// pedido: { itens: [{ p, v, q }], modo, quantos, recado, preco } — "preco" é só o que a
// cliente viu na tela: se as donas mudaram nesse meio-tempo, avisa em vez de cobrar diferente.
export function calcularEmbrulho(
  pedido: unknown,
  sacola: { produtoId: number; variacaoId: number | null; descricao: string; quantidade: number }[],
  config: ConfigEmbrulho | null,
): Embrulho | null {
  if (pedido === undefined || pedido === null) return null;
  if (!config?.ativo) throw new DadoInvalido("O embrulho para presente não está disponível agora. Desmarque para continuar.");
  const e = pedido as { itens?: unknown; modo?: unknown; quantos?: unknown; recado?: unknown; preco?: unknown };
  if (typeof e !== "object" || !Array.isArray(e.itens) || !e.itens.length || e.itens.length > 30) {
    throw new DadoInvalido("Marque o que vai no embrulho para presente.");
  }
  const vistos = new Set<unknown>();
  const itens = e.itens.map((i) => {
    const daSacola = sacola.find((s) => s.produtoId === i?.p && (s.variacaoId === i.v || (i.v === null && s.variacaoId !== null)));
    if (!daSacola || vistos.has(daSacola) || !Number.isInteger(i.q) || i.q < 1 || i.q > daSacola.quantidade) {
      throw new DadoInvalido("Confira o que vai no embrulho para presente.");
    }
    vistos.add(daSacola);
    return { descricao: daSacola.descricao, quantidade: i.q as number };
  });
  if (centavos(Number(e.preco)) !== centavos(config.preco)) {
    throw new DadoInvalido("O preço do embrulho para presente mudou. Confira o valor novo antes de continuar.");
  }
  const unidades = itens.reduce((s, i) => s + i.quantidade, 0);
  const modo: ModoEmbrulho = e.modo === "cada" || e.modo === "jeito" ? e.modo : "junto";
  const recado = limpar(e.recado, 500);
  if (modo === "jeito" && unidades > 1 && !recado) throw new DadoInvalido("Conte como dividir os embrulhos.");
  const quantos = quantosEmbrulhos(unidades, modo, Number.isInteger(e.quantos) ? e.quantos as number : 1, config.max_itens);
  return {
    quantos, total: centavos(config.preco) * quantos / 100,
    detalhe: { modo, preco: config.preco, recado, itens },
  };
}

// Itens para o link da InfinitePay (preço em centavos); o frete entra como item.
export function itensInfinitePay(itens: ItemPreco[], frete: number, nomeFrete: string, presente: boolean, embrulho: Embrulho | null = null,
  cupom: { codigo: string; desconto: number } | null = null) {
  let lista = itens.map((i) => ({
    quantity: i.quantidade,
    price: centavos(i.preco),
    description: i.descricao.slice(0, 120),
  }));
  // O link não aceita preço negativo: com cupom, os produtos viram uma linha só, já com desconto.
  if (cupom && cupom.desconto > 0) {
    const produtos = lista.reduce((s, i) => s + i.quantity * i.price, 0) - centavos(cupom.desconto);
    const nomes = itens.map((i) => `${i.quantidade}x ${i.descricao}`).join(", ");
    lista = produtos > 0 ? [{ quantity: 1, price: produtos, description: `Cupom ${cupom.codigo}: ${nomes}`.slice(0, 120) }] : [];
  }
  if (embrulho && embrulho.total > 0) {
    lista.push({ quantity: embrulho.quantos, price: centavos(embrulho.detalhe.preco), description: "Embrulho para presente" });
  }
  if (frete > 0) lista.push({ quantity: 1, price: centavos(frete), description: `Frete: ${nomeFrete}`.slice(0, 120) });
  if (presente && lista.length) lista[0].description = `${lista[0].description} (embalagem para presente)`.slice(0, 120);
  return lista;
}

// A InfinitePay não documenta o nome do campo com o endereço do link:
// procura nos nomes mais prováveis e, se não achar, qualquer https da InfinitePay.
export function acharLink(resposta: unknown): string | null {
  if (!resposta || typeof resposta !== "object") return null;
  const r = resposta as Record<string, unknown>;
  const ehLink = (x: unknown): x is string =>
    typeof x === "string" && /^https:\/\/[a-z0-9.-]*infinitepay\.io\//i.test(x);
  for (const campo of ["url", "link", "checkout_url", "payment_url", "link_url"]) {
    if (ehLink(r[campo])) return r[campo];
  }
  for (const valor of Object.values(r)) {
    if (ehLink(valor)) return valor;
    if (valor && typeof valor === "object") {
      const dentro = acharLink(valor);
      if (dentro) return dentro;
    }
  }
  return null;
}
