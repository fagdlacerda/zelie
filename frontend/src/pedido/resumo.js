// Resumo do último pedido feito neste aparelho: o que a página "Obrigada" mostra.
// É só para a cliente ver; o que vale é o pedido gravado no banco.

const CHAVE = "zelie-resumo-pedido";
const CHAVE_ULTIMO = "zelie-ultimo-pedido";

export function guardarResumo(resumo) {
  try {
    localStorage.setItem(CHAVE_ULTIMO, resumo.codigo);
    localStorage.setItem(CHAVE, JSON.stringify(resumo));
  } catch { /* sem storage */ }
}

export function ultimoPedido() {
  try { return localStorage.getItem(CHAVE_ULTIMO); } catch { return null; }
}

// O resumo, se for deste pedido e estiver inteiro; senão null.
export function lerResumo(codigo) {
  try {
    const r = JSON.parse(localStorage.getItem(CHAVE) || "null");
    if (!r || r.codigo !== codigo || !Array.isArray(r.itens)) return null;
    return {
      frete: Number.isFinite(r.frete) ? r.frete : null,
      embrulho: typeof r.embrulho?.texto === "string" && Number.isFinite(r.embrulho.total) ? r.embrulho : null,
      cupom: typeof r.cupom?.codigo === "string" && Number.isFinite(r.cupom.desconto) ? r.cupom : null,
      itens: r.itens.filter((i) => i && typeof i.nome === "string" && Number.isFinite(i.total) && Number.isInteger(i.qtd)),
    };
  } catch { return null; }
}

// Esvazia a sacola uma vez só, quando ESTE pedido é pago. Reabrir a página de um
// pedido antigo não apaga a sacola nova.
export function concluirPedido(codigo) {
  if (ultimoPedido() !== codigo) return;
  try {
    localStorage.removeItem("zelie-sacola");
    localStorage.removeItem("zelie-embrulho");
    localStorage.removeItem(CHAVE_ULTIMO);
  } catch { /* sem storage */ }
}
