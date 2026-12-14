// Aviso rápido no pé da tela ("Adicionado à sacola", erros...).

export function toast(mensagem, tipo = "ok") {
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
