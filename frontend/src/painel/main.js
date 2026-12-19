// Ponto de entrada do painel (admin.html): login, permissão e abas (menu lateral; no celular, barra embaixo).

import { siteConfigurado } from "../api/cliente.js";
import { usuarioLogado, entrarComSenha, meuPapel, sair, aoSair } from "../api/auth.js";
import { aoAtualizarDados, carregar, definirPapel } from "./estado.js";
import { mostrarTela } from "./ui.js";
import { configurarProdutos, renderizarProdutos, resumoProdutos } from "./produtos.js";
import { configurarFormulario } from "./formulario.js";
import { configurarEstoque, renderizarEstoque } from "./estoque.js";
import { configurarVendas, carregarVendas, abaVendasVisivel } from "./vendas.js";
import { configurarRegistrarVenda } from "./registrar-venda.js";
import { configurarCategorias, renderizarCategorias } from "./categorias.js";
import { configurarPaginaInicial, carregarPaginaInicialDoPainel } from "./pagina-inicial.js";
import { configurarRelatorios, carregarRelatorios, abaRelatoriosVisivel, subtituloRelatorio } from "./relatorios.js";
import { configurarPedidos, carregarPedidos, abaPedidosVisivel, atualizarContadorPedidos } from "./pedidos.js";
import { carregarCupons, configurarCupons } from "./cupons.js";
import { carregarAjusteEmbrulho, configurarAjusteEmbrulho } from "./ajuste-embrulho.js";

// ---------- Login e permissão ----------

async function entrar(usuario) {
  let papel = null, erro = null;
  try {
    papel = await meuPapel();
  } catch (falha) {
    erro = falha;
    console.error(falha);
  }
  if (erro || !papel) {
    document.getElementById("email-sem-permissao").textContent = usuario.email;
    document.getElementById("sql-admin").textContent = erro
      ? "-- A função is_admin() não foi encontrada.\n-- Rode primeiro o arquivo supabase/02_seguranca_e_funcoes.sql inteiro."
      : `-- para ADMIN (vê e altera tudo):\ninsert into admins (user_id) values ('${usuario.id}');\n\n` +
        `-- ou para VISUALIZADOR (só vê; precisa do 03_visualizadores.sql):\ninsert into visualizadores (user_id) values ('${usuario.id}');`;
    mostrarTela("sem-permissao");
    return;
  }
  definirPapel(papel);
  document.getElementById("email-logado").textContent = usuario.email;
  document.getElementById("papel-logado").textContent = papel === "admin" ? "Pode ver e alterar tudo" : "Só visualiza";
  mostrarTela("painel");
  await carregar();
}

async function aoEnviarLogin(e) {
  e.preventDefault();
  const erro = document.getElementById("login-erro");
  const botao = e.submitter;
  erro.textContent = "";
  botao.disabled = true;

  let usuario;
  try {
    usuario = await entrarComSenha(
      document.getElementById("login-email").value.trim(),
      document.getElementById("login-senha").value,
    );
  } catch (falha) {
    erro.textContent = falha.message.includes("Invalid login")
      ? "E-mail ou senha incorretos."
      : `Não foi possível entrar: ${falha.message}`;
    return;
  } finally {
    botao.disabled = false;
  }
  await entrar(usuario);
}

// ---------- Abas ----------

const ABAS = {
  pedidos: ["Pedidos do site", "Pedidos pagos pelo site esperando envio"],
  produtos: ["Produtos", () => resumoProdutos()],
  planilha: ["Estoque", "Uma linha por tamanho ou cor"],
  vendas: ["Vendas", "Vendas registradas e pagas pelo site"],
  relatorios: ["Relatórios", () => subtituloRelatorio()],
  categorias: ["Categorias", "Clique numa categoria para ver os produtos dela"],
  cupons: ["Cupons", "Códigos de desconto para a compra pelo site"],
  inicio: ["Página inicial", "O que aparece na primeira página da loja. Mudou, salvou: a loja já mostra."],
};
const menuMais = document.getElementById("menu-mais");
const botaoMais = document.getElementById("botao-mais");

function abrirMenuMais(abrir) {
  menuMais.hidden = !abrir;
  botaoMais.setAttribute("aria-expanded", String(abrir));
}

async function irParaAba(aba) {
  Object.keys(ABAS).forEach((a) => { document.getElementById(`aba-${a}`).hidden = a !== aba; });
  document.querySelectorAll(".abas [data-aba]").forEach((b) => {
    const ativa = b.dataset.aba === aba;
    b.classList.toggle("ativo", ativa);
    if (ativa) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
  });
  // no celular, Estoque e Categorias ficam dentro do "Mais"
  botaoMais.classList.toggle("ativo", ["planilha", "relatorios", "categorias", "cupons", "inicio"].includes(aba));
  const [titulo, subtitulo] = ABAS[aba];
  document.getElementById("titulo-aba").textContent = titulo;
  document.getElementById("subtitulo-aba").textContent = typeof subtitulo === "function" ? subtitulo() : subtitulo;
  document.getElementById("tela-painel").dataset.aba = aba;   // o CSS escolhe os botões do topo
  abrirMenuMais(false);
  window.scrollTo({ top: 0 });
  if (aba === "vendas") await carregarVendas();
  if (aba === "pedidos") await Promise.all([carregarPedidos(), carregarAjusteEmbrulho()]);
  if (aba === "cupons") await carregarCupons();
  if (aba === "relatorios") await carregarRelatorios();
  if (aba === "inicio") await carregarPaginaInicialDoPainel();
}

function configurarAbas() {
  document.addEventListener("click", (e) => {
    // só os botões do menu: a própria seção #tela-painel também tem data-aba (a aba aberta)
    const botao = e.target.closest("button[data-aba]");
    if (botao) { irParaAba(botao.dataset.aba); return; }
    // logo: volta para a primeira aba do painel, sem recarregar a página
    const logo = e.target.closest(".painel-logo");
    if (logo && !e.ctrlKey && !e.metaKey && !e.shiftKey && e.button === 0) {
      e.preventDefault();
      irParaAba("pedidos");
      return;
    }
    if (e.target.closest("#botao-mais")) { abrirMenuMais(menuMais.hidden); return; }
    if (!menuMais.hidden && !e.target.closest("#menu-mais")) abrirMenuMais(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !menuMais.hidden) { abrirMenuMais(false); botaoMais.focus(); }
  });
  // "Vender" (barra do celular) abre o mesmo "Registrar venda" do computador
  document.getElementById("botao-vender-celular").addEventListener("click", () => {
    document.getElementById("botao-registrar-venda").click();
  });
}

// "Mostrar" / "Esconder" a senha
function configurarMostrarSenha() {
  const botao = document.getElementById("mostrar-senha");
  const campo = document.getElementById("login-senha");
  botao.addEventListener("click", () => {
    const mostrar = campo.type === "password";
    campo.type = mostrar ? "text" : "password";
    botao.textContent = mostrar ? "Esconder" : "Mostrar";
    botao.setAttribute("aria-pressed", String(mostrar));
  });
}

// ---------- Início ----------

async function iniciar() {
  if (!siteConfigurado) { mostrarTela("config"); return; }

  const usuario = await usuarioLogado();
  if (usuario) await entrar(usuario);
  else mostrarTela("login");

  aoSair(() => mostrarTela("login"));
}

// Quando os dados mudam, cada aba se redesenha (nesta ordem).
aoAtualizarDados(renderizarProdutos);
aoAtualizarDados(renderizarEstoque);
aoAtualizarDados(renderizarCategorias);
aoAtualizarDados(async () => { if (abaVendasVisivel()) await carregarVendas(); });
aoAtualizarDados(async () => { if (abaRelatoriosVisivel()) await carregarRelatorios(); });
aoAtualizarDados(async () => { if (abaPedidosVisivel()) await Promise.all([carregarPedidos(), carregarAjusteEmbrulho()]); else await atualizarContadorPedidos(); });

document.getElementById("form-login").addEventListener("submit", aoEnviarLogin);
document.querySelectorAll("[data-sair]").forEach((b) =>
  b.addEventListener("click", async () => {
    await sair();
    mostrarTela("login");
  })
);
configurarAbas();
configurarMostrarSenha();
configurarProdutos();
configurarFormulario();
configurarEstoque();
configurarVendas();
configurarRegistrarVenda();
configurarCategorias();
configurarPaginaInicial();
configurarRelatorios();
configurarPedidos();
configurarAjusteEmbrulho();
configurarCupons();

iniciar();
