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

// Lança erro se a função is_admin() não existir no banco.
export async function verificarAdmin() {
  const { data, error } = await db.rpc("is_admin");
  if (error) throw error;
  return Boolean(data);
}

export async function sair() {
  await db.auth.signOut();
}

export function aoSair(callback) {
  db.auth.onAuthStateChange((evento) => {
    if (evento === "SIGNED_OUT") callback();
  });
}
