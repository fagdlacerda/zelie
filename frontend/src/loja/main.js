// Ponto de entrada da loja (index.html).

import { siteConfigurado } from "../api/cliente.js";
import { listarCategorias, listarProdutosDaLoja } from "../api/catalogo.js";
import { estado } from "./estado.js";
import { temEstoque } from "./regras.js";
import { configurarCatalogo, renderizarFiltros, renderizarGrade, mostrarAvisoNaGrade } from "./catalogo.js";
import { configurarJanelaProduto, abrirProdutoDoLink } from "./produto.js";
import { configurarSacola, conciliarSacola, atualizarContadorSacola } from "./sacola.js";
import { configurarPedido } from "./pedido.js";
import { montarContatosRodape } from "./rodape.js";
import { configurarTopo } from "./topo.js";

async function iniciar() {
  montarContatosRodape();
  atualizarContadorSacola();

  if (!siteConfigurado) {
    mostrarAvisoNaGrade("O site ainda não foi configurado.<br>Preencha <code>frontend/src/config.js</code> com os dados do Supabase.");
    return;
  }

  let categorias, produtos;
  try {
    [categorias, produtos] = await Promise.all([listarCategorias(), listarProdutosDaLoja()]);
  } catch (erro) {
    console.error(erro);
    mostrarAvisoNaGrade("Não foi possível carregar o catálogo agora. Tente de novo em instantes.");
    return;
  }

  estado.categorias = categorias;
  // na loja só entra o que tem preço e estoque
  estado.produtos = produtos.filter((p) => Number(p.preco) > 0 && temEstoque(p));
  conciliarSacola();
  renderizarFiltros();
  renderizarGrade();
  abrirProdutoDoLink();
}

configurarTopo();
configurarCatalogo();
configurarJanelaProduto();
configurarSacola();
configurarPedido();
iniciar();
