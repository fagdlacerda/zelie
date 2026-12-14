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
    },
  },
});
