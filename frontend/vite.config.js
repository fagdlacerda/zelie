import { resolve } from "node:path";
import { defineConfig } from "vite";

// Duas páginas: a loja (index.html) e o painel (admin.html).
export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        loja: resolve(import.meta.dirname, "index.html"),
        painel: resolve(import.meta.dirname, "admin.html"),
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
});
