// A sacola guardada no navegador (localStorage), sem nada de tela: usada pela
// vitrine (sacola.js) e pela página do produto.
// Formato: [{ p: produto_id, v: variacao_id | null, q: quantidade }]

const CHAVE_SACOLA = "zelie-sacola";

// O localStorage pode ter sido editado à mão: só aceita ids e quantidades inteiros.
const idValido = (x) => Number.isInteger(x) && x > 0;

export function lerSacola() {
  try {
    const dados = JSON.parse(localStorage.getItem(CHAVE_SACOLA) || "[]");
    if (!Array.isArray(dados)) return [];
    return dados
      .filter((i) => i && idValido(i.p) && (i.v === null || idValido(i.v)) && idValido(i.q))
      .map((i) => ({ p: i.p, v: i.v, q: Math.min(i.q, 99) }));
  } catch {
    return [];
  }
}

export function gravarSacola(sacola) {
  try { localStorage.setItem(CHAVE_SACOLA, JSON.stringify(sacola)); } catch { /* modo anônimo */ }
}

export const totalDeItens = (sacola) => sacola.reduce((s, i) => s + i.q, 0);

// Soma qtd ao item (respeitando o estoque da opção). Devolve { sacola, nova, limitado }.
export function somarNaSacola(sacola, produto, variacao, qtd) {
  const vId = variacao ? variacao.id : null;
  const existente = sacola.find((i) => i.p === produto.id && i.v === vId);
  const limite = variacao ? variacao.estoque : 99;
  const atual = existente ? existente.q : 0;
  const nova = Math.min(atual + qtd, limite);
  if (existente) existente.q = nova;
  else sacola.push({ p: produto.id, v: vId, q: nova });
  return { sacola, nova, limitado: nova < atual + qtd, limite };
}
