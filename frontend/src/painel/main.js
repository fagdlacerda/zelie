// Ponto de entrada do painel (admin.html): login, permissão e abas.

import { siteConfigurado } from "../api/cliente.js";
import { usuarioLogado, entrarComSenha, meuPapel, sair, aoSair } from "../api/auth.js";
import { aoAtualizarDados, carregar, definirPapel } from "./estado.js";
import { mostrarTela } from "./ui.js";
import { configurarProdutos, renderizarProdutos } from "./produtos.js";
import { configurarFormulario } from "./formulario.js";
import { configurarEstoque, renderizarEstoque } from "./estoque.js";
import { configurarVendas, carregarVendas, abaVendasVisivel } from "./vendas.js";
import { configurarRegistrarVenda } from "./registrar-venda.js";
import { configurarCategorias, renderizarCategorias } from "./categorias.js";
import { configurarPedidos, carregarPedidos, abaPedidosVisivel, atualizarContadorPedidos } from "./pedidos.js";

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

function configurarAbas() {
  document.querySelector(".abas").addEventListener("click", async (e) => {
    const botao = e.target.closest("[data-aba]");
    if (!botao) return;
    document.querySelectorAll("[data-aba]").forEach((b) => b.classList.toggle("ativo", b === botao));
    ["produtos", "planilha", "pedidos", "vendas", "categorias"].forEach((aba) => {
      document.getElementById(`aba-${aba}`).hidden = botao.dataset.aba !== aba;
    });
    if (botao.dataset.aba === "vendas") await carregarVendas();
    if (botao.dataset.aba === "pedidos") await carregarPedidos();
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
aoAtualizarDados(async () => { if (abaPedidosVisivel()) await carregarPedidos(); else await atualizarContadorPedidos(); });

document.getElementById("form-login").addEventListener("submit", aoEnviarLogin);
document.querySelectorAll("[data-sair]").forEach((b) =>
  b.addEventListener("click", async () => {
    await sair();
    mostrarTela("login");
  })
);
configurarAbas();
configurarProdutos();
configurarFormulario();
configurarEstoque();
configurarVendas();
configurarRegistrarVenda();
configurarCategorias();
configurarPedidos();

iniciar();
