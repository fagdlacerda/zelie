import { resolve } from "node:path";
import { defineConfig, loadEnv } from "vite";

// ---------------------------------------------------------------------
// Cabeçalhos de segurança da Netlify (arquivo dist/_headers), gerados no build
// a partir das variáveis de ambiente — assim o endereço do Supabase fica num só lugar.
// ---------------------------------------------------------------------
function cabecalhosDeSeguranca(env) {
  return {
    name: "zelie-cabecalhos-de-seguranca",
    apply: "build",
    generateBundle() {
      const supabase = (env.VITE_SUPABASE_URL || "").trim().replace(/\/(rest|auth)\/v1\/?$/, "").replace(/\/+$/, "");
      if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(supabase)) {
        this.error(
          "VITE_SUPABASE_URL ausente ou inválida (esperado: https://SEU-PROJETO.supabase.co). " +
          "No computador, crie frontend/.env a partir de .env.example; na Netlify, cadastre em " +
          "Site configuration > Environment variables."
        );
      }
      // Content-Security-Policy: o navegador só carrega o que está listado aqui.
      const csp = [
        "default-src 'self'",
        "script-src 'self'",                                                  // nada de scripts de terceiros
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",      // Google Fonts
        "font-src 'self' https://fonts.gstatic.com",
        `img-src 'self' data: blob: ${supabase}`,                             // fotos do Storage + prévias locais
        `connect-src 'self' ${supabase}`,                                     // só o Supabase da loja
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
        "frame-ancestors 'none'",
        "upgrade-insecure-requests",
      ].join("; ");
      const regras = {
        "/*": {
          "Content-Security-Policy": csp,
          "X-Frame-Options": "DENY",                                          // não abre dentro de outro site
          "X-Content-Type-Options": "nosniff",
          "Referrer-Policy": "strict-origin-when-cross-origin",
          "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
        },
        "/admin.html": { "X-Robots-Tag": "noindex, nofollow" },              // painel fora do Google
        "/pagamento.html": { "X-Robots-Tag": "noindex, nofollow" },
        "/pedido.html": { "X-Robots-Tag": "noindex, nofollow", "Referrer-Policy": "no-referrer" }, // código do pedido no endereço
        "/assets/*": { "Cache-Control": "public, max-age=31536000, immutable" }, // arquivos com hash no nome
      };
      const texto = Object.entries(regras)
        .map(([caminho, valores]) => [caminho, ...Object.entries(valores).map(([k, v]) => `  ${k}: ${v}`)].join("\n"))
        .join("\n");
      this.emitFile({ type: "asset", fileName: "_headers", source: texto + "\n" });
    },
  };
}

// Páginas: a home (index.html), o catálogo (catalogo.html), a compra: sacola e pagamento (pagamento.html), a página do produto (produto.html?id=N), o painel (admin.html), o pedido pago (pedido.html)
// e a política de privacidade (privacidade.html).
export default defineConfig(({ mode }) => ({
  plugins: [cabecalhosDeSeguranca(loadEnv(mode, import.meta.dirname, "VITE_"))],
  build: {
    rollupOptions: {
      input: {
        inicio: resolve(import.meta.dirname, "index.html"),
        loja: resolve(import.meta.dirname, "catalogo.html"),
        produto: resolve(import.meta.dirname, "produto.html"),
        painel: resolve(import.meta.dirname, "admin.html"),
        compra: resolve(import.meta.dirname, "pagamento.html"),
        pedido: resolve(import.meta.dirname, "pedido.html"),
        privacidade: resolve(import.meta.dirname, "privacidade.html"),
      },
      output: {
        // Separa as bibliotecas do código da loja (o navegador guarda em cache).
        manualChunks(id) {
          if (id.includes("node_modules")) return "bibliotecas";
          if (id.includes("/src/api/") || id.includes("/src/comum/") || id.endsWith("/src/config.js")) return "comum";
        },
        // o código de compatibilidade do Vite (modulepreload) ganha nome próprio
        chunkFileNames: (chunk) =>
          chunk.moduleIds.some((m) => m.includes("modulepreload-polyfill")) ? "assets/compatibilidade-[hash].js" : "assets/[name]-[hash].js",
        assetFileNames: (arquivo) =>
          arquivo.names?.some((n) => n.endsWith(".css")) ? "assets/estilo-[hash][extname]" : "assets/[name]-[hash][extname]",
      },
    },
  },
}));
