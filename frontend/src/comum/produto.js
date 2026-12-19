// Regras de produto e variações usadas pela loja e pelo painel.

const ORDEM_TAMANHOS = ["PP", "P", "M", "G", "GG", "XG", "XGG", "U", "ÚNICO"];

export function compararTamanhos(a, b) {
  const ta = (a || "").toUpperCase();
  const tb = (b || "").toUpperCase();
  const na = Number(ta), nb = Number(tb);
  if (!isNaN(na) && !isNaN(nb) && ta && tb) return na - nb;
  const ia = ORDEM_TAMANHOS.indexOf(ta), ib = ORDEM_TAMANHOS.indexOf(tb);
  if (ia !== -1 && ib !== -1) return ia - ib;
  if (ia !== -1) return -1;
  if (ib !== -1) return 1;
  return ta.localeCompare(tb, "pt-BR", { numeric: true }); // "30ml" antes de "100ml"
}

export function ordenarVariacoes(variacoes) {
  return [...(variacoes || [])].sort(
    (a, b) => compararTamanhos(a.tamanho, b.tamanho) ||
      (a.cor || "").localeCompare(b.cor || "", "pt-BR") ||
      a.id - b.id
  );
}

// "M · Rosa bebê", "40ml", "Cor 02"
export function rotuloVariacao(v) {
  return [v.tamanho, v.cor].filter(Boolean).join(" · ");
}

// Preço da opção (se tiver um próprio) ou do produto.
export function precoDe(produto, variacao) {
  return Number(variacao && variacao.preco !== null && variacao.preco !== undefined ? variacao.preco : produto.preco);
}

// Fotos do produto, a principal primeiro.
export function fotosDoProduto(produto) {
  return (produto.fotos && produto.fotos.length ? produto.fotos : [produto.foto_url]).filter(Boolean);
}

// Ordem na tela da categoria: primeiro os que a dona posicionou no painel,
// depois os outros, do mais novo para o mais antigo.
export function ordemDaLoja(a, b) {
  return (a.posicao ?? Infinity) === (b.posicao ?? Infinity)
    ? b.id - a.id
    : (a.posicao ?? Infinity) - (b.posicao ?? Infinity);
}
