// Login do painel (Supabase Auth) e verificação de administrador.

import { db } from "./cliente.js";

export async function usuarioLogado() {
  const { data: { session } } = await db.auth.getSession();
  return session ? session.user : null;
}

export async function entrarComSenha(email, senha) {
  const { data, error } = await db.auth.signInWithPassword({ email, password: senha });
  if (error) throw error;
  return data.user;
}

// Papel de quem está logado: "admin", "visualizador" ou null (sem acesso).
// Se o 03_visualizadores.sql ainda não foi rodado, cai para a checagem antiga
// de admin. Lança erro se nem a função is_admin() existir no banco.
export async function meuPapel() {
  const papel = await db.rpc("meu_papel");
  if (!papel.error) return papel.data || null;

  const { data, error } = await db.rpc("is_admin");
  if (error) throw error;
  return data ? "admin" : null;
}

// ---------- Verificação em duas etapas (2FA, app autenticador) ----------
// O banco só reconhece admin/visualizador com sessão "aal2" (senha + código).

// "ok" = sessão já passou pelo código; "codigo" = tem 2FA, falta digitar;
// "cadastrar" = ainda não cadastrou o app autenticador.
export async function situacao2FA() {
  const { data, error } = await db.auth.mfa.getAuthenticatorAssuranceLevel();
  if (error) throw error;
  if (data.currentLevel === "aal2") return "ok";
  return data.nextLevel === "aal2" ? "codigo" : "cadastrar";
}

// Começa o cadastro: devolve { id, qr (imagem), segredo (para digitar à mão) }.
export async function iniciarCadastro2FA() {
  // cadastros abandonados no meio (sem confirmar o código) atrapalham um novo
  const lista = await db.auth.mfa.listFactors();
  if (lista.error) throw lista.error;
  for (const f of lista.data.all.filter((f) => f.status === "unverified")) {
    await db.auth.mfa.unenroll({ factorId: f.id });
  }
  const { data, error } = await db.auth.mfa.enroll({
    factorType: "totp",
    friendlyName: `Painel Zeliê ${new Date().toLocaleDateString("pt-BR")} ${Date.now() % 10000}`,
    issuer: "Zeliê",
  });
  if (error) throw error;
  return { id: data.id, qr: data.totp.qr_code, segredo: data.totp.secret };
}

// Confere o código de 6 dígitos. Sem factorId, usa o app já cadastrado.
export async function confirmarCodigo2FA(codigo, factorId = null) {
  if (!factorId) {
    const lista = await db.auth.mfa.listFactors();
    if (lista.error) throw lista.error;
    const fator = lista.data.totp.find((f) => f.status === "verified");
    if (!fator) throw new Error("nenhum app autenticador cadastrado");
    factorId = fator.id;
  }
  const { error } = await db.auth.mfa.challengeAndVerify({ factorId, code: codigo });
  if (error) throw error;
}

export async function sair() {
  await db.auth.signOut();
}

export function aoSair(callback) {
  db.auth.onAuthStateChange((evento) => {
    if (evento === "SIGNED_OUT") callback();
  });
}
