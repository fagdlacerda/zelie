// Regras do catálogo usadas pelo menu e pela tela de categoria:
// busca por nome e categorias que têm produto.

const normalizar = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

// Produtos cujo nome ou categoria tem TODAS as palavras digitadas (sem ligar para acento).
export function buscarProdutos(produtos, texto) {
  const palavras = normalizar(texto).split(/\s+/).filter(Boolean);
  if (!palavras.length) return [];
  return produtos.filter((p) => {
    const alvo = normalizar(`${p.nome} ${p.categorias?.nome || ""}`);
    return palavras.every((w) => alvo.includes(w));
  });
}

// [{ id, nome, total }], da categoria com mais produtos para a com menos.
export function categoriasComTotal(categorias, produtos) {
  const totais = new Map();
  produtos.forEach((p) => totais.set(p.categoria_id, (totais.get(p.categoria_id) || 0) + 1));
  return categorias
    .filter((c) => totais.has(c.id))
    .map((c) => ({ ...c, total: totais.get(c.id) }))
    .sort((a, b) => b.total - a.total || a.nome.localeCompare(b.nome, "pt-BR"));
}

export const linkDaCategoria = (id) => (id ? `catalogo.html?categoria=${id}` : "catalogo.html");
export const linkDaBusca = (texto) => `catalogo.html?busca=${encodeURIComponent(texto.trim())}`;
