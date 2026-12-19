// Ponto de entrada do catálogo (catalogo.html): tela de categoria e sacola pequena.

import { siteConfigurado } from "../api/cliente.js";
import { listarCategorias, listarProdutosDaLoja } from "../api/catalogo.js";
import { atualizarContador, configurarMenu, montarMenuERodape, montarRodape } from "../novo/cabecalho.js";
import { estado } from "./estado.js";
import { temEstoque } from "./regras.js";
import { abrirDoEndereco, configurarCatalogo, mostrarAviso } from "./catalogo.js";
import { configurarGaveta, produtosDaGaveta } from "../novo/gaveta.js";

async function iniciar() {
  montarRodape();
  atualizarContador();

  if (!siteConfigurado) {
    mostrarAviso("O site ainda não foi configurado.");
    return;
  }

  let categorias, produtos;
  try {
    [categorias, produtos] = await Promise.all([listarCategorias(), listarProdutosDaLoja()]);
  } catch (erro) {
    console.error(erro);
    mostrarAviso("Não foi possível carregar os produtos agora. Tente de novo em instantes.");
    return;
  }

  estado.categorias = categorias;
  // na loja só entra o que tem preço e estoque
  estado.produtos = produtos.filter((p) => Number(p.preco) > 0 && temEstoque(p));
  montarMenuERodape(categorias, estado.produtos);
  abrirDoEndereco();
  produtosDaGaveta(estado.produtos);
}

// links antigos (site/#produto-12) vão para a página do produto
const produtoAntigo = location.hash.match(/^#produto-(\d+)$/);
if (produtoAntigo) location.replace(`produto.html?id=${produtoAntigo[1]}`);

configurarMenu();
configurarCatalogo();
configurarGaveta();
iniciar();
