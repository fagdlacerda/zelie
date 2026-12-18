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
export function totais(itens: ItemPreco[], frete: number) {
  const subtotalC = itens.reduce((s, i) => s + centavos(i.preco) * i.quantidade, 0);
  const freteC = centavos(frete);
  return { subtotal: subtotalC / 100, frete: freteC / 100, total: (subtotalC + freteC) / 100, totalCentavos: subtotalC + freteC };
}

export const VALOR_MINIMO = 1; // R$ 1,00: mínimo da InfinitePay

// Itens para o link da InfinitePay (preço em centavos); o frete entra como item.
export function itensInfinitePay(itens: ItemPreco[], frete: number, nomeFrete: string, presente: boolean) {
  const lista = itens.map((i) => ({
    quantity: i.quantidade,
    price: centavos(i.preco),
    description: i.descricao.slice(0, 120),
  }));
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
