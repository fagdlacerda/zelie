// Ponto de entrada do catálogo (catalogo.html): vitrine com todos os produtos, sacola e pagamento.

import { siteConfigurado } from "../api/cliente.js";
import { listarCategorias, listarProdutosDaLoja } from "../api/catalogo.js";
import { estado } from "./estado.js";
import { temEstoque } from "./regras.js";
import { configurarCatalogo, renderizarFiltros, renderizarGrade, mostrarAvisoNaGrade } from "./catalogo.js";
import { configurarSacola, conciliarSacola, atualizarContadorSacola, abrirSacola } from "./sacola.js";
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
  // link de uma categoria (home e página do produto): catalogo.html?categoria=3#catalogo
  const categoriaDoLink = Number(new URLSearchParams(location.search).get("categoria"));
  if (categoriaDoLink && categorias.some((c) => c.id === categoriaDoLink)) estado.categoria = categoriaDoLink;
  conciliarSacola();
  renderizarFiltros();
  renderizarGrade();
  // a página do produto manda para cá ao clicar na sacola
  if (location.hash === "#sacola") {
    history.replaceState(null, "", location.pathname + location.search);
    abrirSacola();
  }
}

// links antigos (site/#produto-12) vão para a página do produto
const produtoAntigo = location.hash.match(/^#produto-(\d+)$/);
if (produtoAntigo) location.replace(`produto.html?id=${produtoAntigo[1]}`);

configurarTopo();
configurarCatalogo();
configurarSacola();
configurarPedido();
iniciar();
