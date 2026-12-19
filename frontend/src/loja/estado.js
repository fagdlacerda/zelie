// Estado do catálogo, compartilhado entre os módulos da loja.

export const estado = {
  produtos: [],      // só os que aparecem na loja (com preço e estoque), mais novos primeiro
  categorias: [],
  categoria: null,   // id da categoria aberta (null = todas)
  busca: "",         // texto buscado no menu (?busca=...)
  tamanho: null,     // tamanho escolhido (null = todos)
  ordem: null,       // "destaque" | "novos" | "menor" | "maior" (null = a padrão da tela)
  mostrar: 0,        // quantos produtos aparecem antes do "Mostrar mais"
};
