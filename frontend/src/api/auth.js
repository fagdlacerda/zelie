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

export async function sair() {
  await db.auth.signOut();
}

export function aoSair(callback) {
  db.auth.onAuthStateChange((evento) => {
    if (evento === "SIGNED_OUT") callback();
  });
}
