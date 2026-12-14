// Estado da vitrine, compartilhado entre os módulos da loja.

export const estado = {
  produtos: [],      // só os que aparecem na loja (com preço e estoque)
  categorias: [],
  categoria: null,   // id da categoria escolhida (null = todas)
  tamanho: null,     // tamanho escolhido (null = todos)
};
