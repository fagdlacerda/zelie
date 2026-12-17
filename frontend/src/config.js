// Configuração da loja, lida das variáveis de ambiente (arquivo .env no computador,
// "Environment variables" na Netlify). Modelo com explicações em .env.example.
//
// O Vite só expõe ao navegador variáveis que começam com VITE_. Tudo aqui é público
// por natureza (aparece no site): nunca coloque segredos em variáveis VITE_.

const env = import.meta.env;

export const CONFIG = {
  supabaseUrl: env.VITE_SUPABASE_URL ?? "",
  supabaseAnonKey: env.VITE_SUPABASE_ANON_KEY ?? "",
  whatsapp: env.VITE_WHATSAPP ?? "",      // DDI + DDD + número, só dígitos
  instagram: env.VITE_INSTAGRAM ?? "",    // @ da loja, sem o @
};
