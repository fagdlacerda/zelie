// Conexão com o backend (Supabase). Só a pasta api/ importa este arquivo.

import { createClient } from "@supabase/supabase-js";
import { CONFIG } from "../config.js";

export const BUCKET_FOTOS = "produtos";

export const siteConfigurado =
  Boolean(CONFIG.supabaseUrl && CONFIG.supabaseAnonKey) &&
  !CONFIG.supabaseUrl.startsWith("COLE_AQUI") &&
  !CONFIG.supabaseAnonKey.startsWith("COLE_AQUI");

// Aceita a URL mesmo se vier com "/rest/v1/" ou barra no fim (a biblioteca quer só a base).
const urlBase = siteConfigurado
  ? CONFIG.supabaseUrl.trim().replace(/\/(rest|auth)\/v1\/?$/, "").replace(/\/+$/, "")
  : "";

export const db = siteConfigurado ? createClient(urlBase, CONFIG.supabaseAnonKey) : null;

// Respostas do Supabase vêm como { data, error }: devolve os dados ou lança o erro.
export function verificar({ data, error }) {
  if (error) throw error;
  return data;
}
