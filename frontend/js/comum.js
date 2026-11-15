// Código compartilhado entre a vitrine (index.html) e o painel (admin.html).

const CFG = window.ZELIE_CONFIG || {};
const BUCKET_FOTOS = "produtos";

const siteConfigurado =
  Boolean(CFG.supabaseUrl && CFG.supabaseAnonKey) &&
  !CFG.supabaseUrl.startsWith("COLE_AQUI") &&
  !CFG.supabaseAnonKey.startsWith("COLE_AQUI");

// Aceita a URL mesmo se vier com "/rest/v1/" ou barra no fim (a biblioteca quer só a base).
const SUPABASE_URL = siteConfigurado
  ? CFG.supabaseUrl.trim().replace(/\/(rest|auth)\/v1\/?$/, "").replace(/\/+$/, "")
  : "";

const db = siteConfigurado
  ? window.supabase.createClient(SUPABASE_URL, CFG.supabaseAnonKey)
  : null;

function formatarPreco(valor) {
  return Number(valor).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

// Escapa texto antes de colocar em HTML (evita quebrar a página com < ou ").
function esc(texto) {
  return String(texto ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[c]);
}

const ORDEM_TAMANHOS = ["PP", "P", "M", "G", "GG", "XG", "XGG", "U", "ÚNICO"];

function compararTamanhos(a, b) {
  const ta = (a || "").toUpperCase();
  const tb = (b || "").toUpperCase();
  const na = Number(ta), nb = Number(tb);
  if (!isNaN(na) && !isNaN(nb) && ta && tb) return na - nb;
  const ia = ORDEM_TAMANHOS.indexOf(ta), ib = ORDEM_TAMANHOS.indexOf(tb);
  if (ia !== -1 && ib !== -1) return ia - ib;
  if (ia !== -1) return -1;
  if (ib !== -1) return 1;
  return ta.localeCompare(tb, "pt-BR", { numeric: true }); // "30ml" antes de "100ml"
}

function ordenarVariacoes(variacoes) {
  return [...(variacoes || [])].sort(
    (a, b) => compararTamanhos(a.tamanho, b.tamanho) ||
      (a.cor || "").localeCompare(b.cor || "", "pt-BR") ||
      a.id - b.id
  );
}

function rotuloVariacao(v) {
  return [v.tamanho, v.cor].filter(Boolean).join(" · ");
}

function toast(mensagem, tipo = "ok") {
  let el = document.getElementById("toast");
  if (!el) {
    el = document.createElement("div");
    el.id = "toast";
    el.setAttribute("role", "status");
    document.body.appendChild(el);
  }
  el.textContent = mensagem;
  el.className = `toast toast-${tipo} visivel`;
  clearTimeout(el._timer);
  el._timer = setTimeout(() => el.classList.remove("visivel"), 3500);
}
