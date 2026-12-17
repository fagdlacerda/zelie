// Regras de frete da Zeliê (sem acesso à rede: só contas, para dar para testar).
// Usado pelas Edge Functions "frete" e, depois, "criar-pedido".

export const CEP_ORIGEM = "01001000";
export const VALOR_ENTREGA_LOCAL = 15;
export const HORA_LIMITE_MESMO_DIA = 16; // pedidos até 16h saem no mesmo dia
export const CIDADES_LOCAIS = ["goiania", "aparecida de goiania"]; // UF GO

// Caixa padrão (cm) e peso da caixa vazia (g)
export const CAIXA = { largura: 25, comprimento: 25, altura: 10 };
export const PESO_CAIXA_G = 200;

// Se a categoria ainda não tiver valores cadastrados
const PESO_PADRAO_G = 300;
const ITENS_POR_CAIXA_PADRAO = 4;

export type ItemFrete = {
  quantidade: number;
  pesoG: number | null;          // peso do produto (vazio = usa o da categoria)
  pesoCategoriaG: number | null;
  itensPorCaixa: number | null;  // quantas peças desta categoria cabem numa caixa
  preco: number;                 // preço unitário (para o valor declarado)
};

export type Volume = { width: number; height: number; length: number; weight: number; insurance: number };

// "Goiânia" -> "goiania"
export function normalizar(texto: string): string {
  return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

export function cepValido(cep: string): boolean {
  return /^[0-9]{8}$/.test(cep);
}

export function ehEntregaLocal(cidade: string, uf: string): boolean {
  return uf.toUpperCase() === "GO" && CIDADES_LOCAIS.includes(normalizar(cidade));
}

// Hora atual em Goiânia (mesmo fuso de Brasília)
export function horaEmGoiania(agora: Date = new Date()): number {
  const texto = new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo", hour: "2-digit", hourCycle: "h23",
  }).format(agora);
  return Number(texto);
}

export function entregaHoje(agora: Date = new Date()): boolean {
  return horaEmGoiania(agora) < HORA_LIMITE_MESMO_DIA;
}

// Quantas caixas o pedido precisa e o peso de cada uma (para os Correios).
// Cada peça "ocupa" 1/itensPorCaixa de uma caixa; arredonda a soma para cima.
// O peso dos itens é dividido igualmente entre as caixas (aproximação).
export function montarVolumes(itens: ItemFrete[]): { caixas: number; pesoTotalG: number; volumes: Volume[] } {
  let ocupacao = 0;
  let pesoItensG = 0;
  let valor = 0;
  for (const it of itens) {
    const porCaixa = it.itensPorCaixa ?? ITENS_POR_CAIXA_PADRAO;
    const peso = it.pesoG ?? it.pesoCategoriaG ?? PESO_PADRAO_G;
    ocupacao += it.quantidade / porCaixa;
    pesoItensG += it.quantidade * peso;
    valor += it.quantidade * it.preco;
  }
  // tolerância para erro de arredondamento (ex.: 3 x 1/3 = 0.9999...)
  const caixas = Math.max(1, Math.ceil(ocupacao - 1e-9));
  const pesoPorCaixaG = pesoItensG / caixas + PESO_CAIXA_G;
  const volumes: Volume[] = Array.from({ length: caixas }, () => ({
    width: CAIXA.largura,
    height: CAIXA.altura,
    length: CAIXA.comprimento,
    weight: Math.round(pesoPorCaixaG) / 1000,                 // kg
    insurance: Math.round((valor / caixas) * 100) / 100,      // valor declarado (R$)
  }));
  return { caixas, pesoTotalG: Math.round(pesoItensG + caixas * PESO_CAIXA_G), volumes };
}
