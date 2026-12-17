// Ponto de entrada do painel (admin.html): login, permissão e abas.

import { siteConfigurado } from "../api/cliente.js";
import {
  usuarioLogado, entrarComSenha, meuPapel, sair, aoSair,
  situacao2FA, iniciarCadastro2FA, confirmarCodigo2FA,
} from "../api/auth.js";
import { aoAtualizarDados, carregar, definirPapel } from "./estado.js";
import { mostrarTela } from "./ui.js";
import { configurarProdutos, renderizarProdutos } from "./produtos.js";
import { configurarFormulario } from "./formulario.js";
import { configurarEstoque, renderizarEstoque } from "./estoque.js";
import { configurarVendas, carregarVendas, abaVendasVisivel } from "./vendas.js";
import { configurarRegistrarVenda } from "./registrar-venda.js";
import { configurarCategorias, renderizarCategorias } from "./categorias.js";

// ---------- Login e permissão ----------

let usuarioAtual = null;
let fatorEmCadastro = null;

// Depois da senha: confere o 2FA e só então abre o painel.
async function entrar(usuario) {
  usuarioAtual = usuario;
  let etapa;
  try {
    etapa = await situacao2FA();
  } catch (falha) {
    console.error(falha);
    mostrarTela("login");
    document.getElementById("login-erro").textContent =
      `Não foi possível conferir a verificação em duas etapas: ${falha.message}`;
    return;
  }
  if (etapa === "codigo") {
    document.getElementById("erro-2fa-codigo").textContent = "";
    document.getElementById("codigo-2fa").value = "";
    mostrarTela("2fa-codigo");
    document.getElementById("codigo-2fa").focus();
    return;
  }
  if (etapa === "cadastrar") {
    await mostrarCadastro2FA();
    return;
  }
  await abrirPainel(usuario);
}

async function mostrarCadastro2FA() {
  const erro = document.getElementById("erro-2fa-cadastro");
  const qr = document.getElementById("qr-2fa");
  erro.textContent = "";
  qr.hidden = true;
  document.getElementById("codigo-2fa-cadastro").value = "";
  mostrarTela("2fa-cadastro");
  try {
    const cadastro = await iniciarCadastro2FA();
    fatorEmCadastro = cadastro.id;
    qr.src = cadastro.qr;
    qr.hidden = false;
    document.getElementById("segredo-2fa").textContent = cadastro.segredo;
  } catch (falha) {
    console.error(falha);
    erro.textContent = `Não foi possível começar o cadastro: ${falha.message}`;
  }
}

function mensagemErroCodigo(falha) {
  return /invalid|expired|code/i.test(falha.message)
    ? "Código incorreto ou vencido. Espere o próximo código do app e tente de novo."
    : `Não foi possível confirmar: ${falha.message}`;
}

async function aoEnviarCodigo(e, campoId, erroId, factorId) {
  e.preventDefault();
  const erro = document.getElementById(erroId);
  const botao = e.submitter;
  const codigo = document.getElementById(campoId).value.replace(/\D/g, "");
  erro.textContent = "";
  if (codigo.length !== 6) { erro.textContent = "O código tem 6 dígitos."; return; }
  botao.disabled = true;
  try {
    await confirmarCodigo2FA(codigo, factorId());
  } catch (falha) {
    erro.textContent = mensagemErroCodigo(falha);
    return;
  } finally {
    botao.disabled = false;
  }
  fatorEmCadastro = null;
  await abrirPainel(usuarioAtual);
}

async function abrirPainel(usuario) {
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
    ["produtos", "planilha", "vendas", "categorias"].forEach((aba) => {
      document.getElementById(`aba-${aba}`).hidden = botao.dataset.aba !== aba;
    });
    if (botao.dataset.aba === "vendas") await carregarVendas();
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

document.getElementById("form-login").addEventListener("submit", aoEnviarLogin);
document.getElementById("form-2fa-codigo").addEventListener("submit", (e) =>
  aoEnviarCodigo(e, "codigo-2fa", "erro-2fa-codigo", () => null));
document.getElementById("form-2fa-cadastro").addEventListener("submit", (e) =>
  aoEnviarCodigo(e, "codigo-2fa-cadastro", "erro-2fa-cadastro", () => fatorEmCadastro));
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

iniciar();
