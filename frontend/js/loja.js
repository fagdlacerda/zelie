// Vitrine: carrega o catálogo do Supabase, filtra e abre o pedido no WhatsApp/Instagram.

const ICONE_WHATSAPP = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.2.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.9 11.9 0 0 0 4.6 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .2-1.3c-.1-.1-.3-.2-.5-.3z"/></svg>';
const ICONE_INSTAGRAM = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg>';

const estado = {
  produtos: [],
  categorias: [],
  categoria: null, // id da categoria escolhida (null = todas)
  tamanho: null,   // tamanho escolhido (null = todos)
};

const grade = document.getElementById("grade");
const janela = document.getElementById("janela-produto");
const conteudoJanela = document.getElementById("conteudo-produto");

// ---------- Regras de estoque ----------

// Opções escolhíveis = variações com tamanho ou cor.
function opcoesDoProduto(p) {
  return ordenarVariacoes(p.variacoes).filter((v) => v.tamanho || v.cor);
}

function estoqueTotal(p) {
  return (p.variacoes || []).reduce((soma, v) => soma + (v.estoque || 0), 0);
}

// Sem variação cadastrada = produto simples, considerado disponível.
function estaEsgotado(p) {
  return (p.variacoes || []).length > 0 && estoqueTotal(p) === 0;
}

// ---------- Carregamento ----------

async function iniciar() {
  montarContatosRodape();

  if (!db) {
    grade.innerHTML = '<p class="aviso">O site ainda não foi configurado.<br>Preencha <code>frontend/js/config.js</code> com os dados do Supabase.</p>';
    return;
  }

  const [cats, prods] = await Promise.all([
    db.from("categorias").select("id, nome").order("nome"),
    db.from("produtos")
      .select("id, nome, preco, descricao, foto_url, categoria_id, categorias(nome), variacoes(id, tamanho, cor, estoque)")
      .order("id", { ascending: false }),
  ]);

  if (cats.error || prods.error) {
    console.error(cats.error || prods.error);
    grade.innerHTML = '<p class="aviso">Não foi possível carregar o catálogo agora. Tente de novo em instantes.</p>';
    return;
  }

  estado.categorias = cats.data;
  estado.produtos = prods.data;
  renderizarFiltros();
  renderizarGrade();
  abrirProdutoDoLink();
}

// ---------- Filtros ----------

function renderizarFiltros() {
  const elCats = document.getElementById("filtro-categorias");
  const usadas = new Set(estado.produtos.map((p) => p.categoria_id));
  const cats = estado.categorias.filter((c) => usadas.has(c.id));

  elCats.innerHTML =
    `<button class="chip ${estado.categoria === null ? "ativo" : ""}" data-categoria="">Tudo</button>` +
    cats.map((c) =>
      `<button class="chip ${estado.categoria === c.id ? "ativo" : ""}" data-categoria="${c.id}">${esc(c.nome)}</button>`
    ).join("");

  // tamanhos disponíveis (com estoque) dentro da categoria escolhida
  const tamanhos = new Set();
  produtosDaCategoria().forEach((p) =>
    (p.variacoes || []).forEach((v) => { if (v.tamanho && v.estoque > 0) tamanhos.add(v.tamanho); })
  );
  const lista = [...tamanhos].sort(compararTamanhos);
  if (estado.tamanho && !tamanhos.has(estado.tamanho)) estado.tamanho = null;

  const elTam = document.getElementById("filtro-tamanhos");
  elTam.hidden = lista.length === 0;
  elTam.innerHTML =
    '<span class="chips-rotulo">Tamanho</span>' +
    `<button class="chip chip-pequeno ${estado.tamanho === null ? "ativo" : ""}" data-tamanho="">Todos</button>` +
    lista.map((t) =>
      `<button class="chip chip-pequeno ${estado.tamanho === t ? "ativo" : ""}" data-tamanho="${esc(t)}">${esc(t)}</button>`
    ).join("");
}

function produtosDaCategoria() {
  return estado.categoria === null
    ? estado.produtos
    : estado.produtos.filter((p) => p.categoria_id === estado.categoria);
}

function produtosFiltrados() {
  let lista = produtosDaCategoria();
  if (estado.tamanho) {
    lista = lista.filter((p) =>
      (p.variacoes || []).some((v) => v.tamanho === estado.tamanho && v.estoque > 0)
    );
  }
  // disponíveis primeiro, esgotados no fim
  return [...lista].sort((a, b) => Number(estaEsgotado(a)) - Number(estaEsgotado(b)));
}

document.getElementById("filtro-categorias").addEventListener("click", (e) => {
  const botao = e.target.closest("[data-categoria]");
  if (!botao) return;
  estado.categoria = botao.dataset.categoria ? Number(botao.dataset.categoria) : null;
  renderizarFiltros();
  renderizarGrade();
});

document.getElementById("filtro-tamanhos").addEventListener("click", (e) => {
  const botao = e.target.closest("[data-tamanho]");
  if (!botao) return;
  estado.tamanho = botao.dataset.tamanho || null;
  renderizarFiltros();
  renderizarGrade();
});

// ---------- Grade ----------

function htmlFoto(p) {
  return p.foto_url
    ? `<img src="${esc(p.foto_url)}" alt="${esc(p.nome)}" loading="lazy">`
    : `<div class="sem-foto" aria-hidden="true">${esc(p.nome.charAt(0).toUpperCase())}</div>`;
}

function renderizarGrade() {
  const lista = produtosFiltrados();
  if (estado.produtos.length === 0) {
    grade.innerHTML = '<p class="vazio">Novidades chegando em breve ✨</p>';
    return;
  }
  if (lista.length === 0) {
    grade.innerHTML = '<p class="vazio">Nenhum produto com esse filtro no momento.</p>';
    return;
  }
  grade.innerHTML = lista.map((p) => {
    const esgotado = estaEsgotado(p);
    return `
      <button class="card ${esgotado ? "esgotado" : ""}" data-produto="${p.id}" type="button">
        <div class="card-foto">
          ${htmlFoto(p)}
          ${esgotado ? '<span class="selo">Esgotado</span>' : ""}
        </div>
        <div class="card-info">
          <div class="card-categoria">${esc(p.categorias?.nome || "")}</div>
          <div class="card-nome">${esc(p.nome)}</div>
          <div class="card-preco">${formatarPreco(p.preco)}</div>
        </div>
      </button>`;
  }).join("");
}

grade.addEventListener("click", (e) => {
  const card = e.target.closest("[data-produto]");
  if (card) abrirProduto(Number(card.dataset.produto));
});

// ---------- Detalhe do produto ----------

let produtoAberto = null;
let opcaoEscolhida = null;

function abrirProduto(id) {
  const p = estado.produtos.find((x) => x.id === id);
  if (!p) return;
  produtoAberto = p;
  opcaoEscolhida = null;

  const opcoes = opcoesDoProduto(p);
  const disponiveis = opcoes.filter((v) => v.estoque > 0);
  if (disponiveis.length === 1) opcaoEscolhida = disponiveis[0];

  const temTamanho = opcoes.some((v) => v.tamanho);
  const temCor = opcoes.some((v) => v.cor);
  const rotulo = temTamanho && temCor ? "Tamanho · Cor" : temTamanho ? "Tamanho" : "Cor";

  conteudoJanela.innerHTML = `
    <div class="produto-detalhe">
      <div class="card-foto">${htmlFoto(p)}</div>
      <div class="detalhe-info">
        <div class="card-categoria">${esc(p.categorias?.nome || "")}</div>
        <h2 id="detalhe-nome">${esc(p.nome)}</h2>
        <div class="detalhe-preco">${formatarPreco(p.preco)}</div>
        ${p.descricao ? `<p class="detalhe-descricao">${esc(p.descricao)}</p>` : ""}
        ${opcoes.length ? `
          <div>
            <div class="rotulo-pequeno">${rotulo}</div>
            <div class="opcoes" id="opcoes" style="margin-top:8px">
              ${opcoes.map((v) => `
                <button type="button" class="opcao ${opcaoEscolhida?.id === v.id ? "ativo" : ""}"
                  data-variacao="${v.id}" ${v.estoque > 0 ? "" : 'disabled title="Esgotado"'}>
                  ${esc(rotuloVariacao(v))}
                </button>`).join("")}
            </div>
          </div>` : ""}
        <div class="estoque-info" id="estoque-info"></div>
        <div class="acoes" id="acoes"></div>
      </div>
    </div>`;

  atualizarAcoes();
  janela.showModal();
  history.replaceState(null, "", `#produto-${p.id}`);
}

function atualizarAcoes() {
  const p = produtoAberto;
  const opcoes = opcoesDoProduto(p);
  const esgotado = estaEsgotado(p);
  const precisaEscolher = opcoes.length > 0 && !opcaoEscolhida;

  const info = document.getElementById("estoque-info");
  if (esgotado) info.textContent = "Esgotado no momento — chame a gente para saber quando volta.";
  else if (precisaEscolher) info.textContent = "Escolha uma opção acima.";
  else if (opcaoEscolhida && opcaoEscolhida.estoque <= 2) info.textContent = "Últimas unidades!";
  else info.textContent = "";

  const bloqueado = precisaEscolher && !esgotado;
  const acoes = document.getElementById("acoes");
  let html = "";
  if (CFG.whatsapp) {
    html += `<button type="button" class="botao botao-whatsapp" data-canal="whatsapp" ${bloqueado ? "disabled" : ""}>
      ${ICONE_WHATSAPP} ${esgotado ? "Perguntar pelo WhatsApp" : "Pedir pelo WhatsApp"}</button>`;
  }
  if (CFG.instagram) {
    html += `<button type="button" class="botao botao-instagram" data-canal="instagram" ${bloqueado ? "disabled" : ""}>
      ${ICONE_INSTAGRAM} ${esgotado ? "Perguntar pelo Instagram" : "Pedir pelo Instagram"}</button>`;
  }
  if (!html) html = '<p class="campo-ajuda">Contato ainda não configurado.</p>';
  acoes.innerHTML = html;
}

function montarMensagem() {
  const p = produtoAberto;
  const linhas = [`Olá! Vi no site da Zeliê e tenho interesse:`, ``, `• ${p.nome}`];
  if (opcaoEscolhida?.tamanho) linhas.push(`• Tamanho: ${opcaoEscolhida.tamanho}`);
  if (opcaoEscolhida?.cor) linhas.push(`• Cor: ${opcaoEscolhida.cor}`);
  linhas.push(`• Preço: ${formatarPreco(p.preco)}`, ``);
  linhas.push(estaEsgotado(p) ? "Vai voltar ao estoque?" : "Ainda está disponível?");
  return linhas.join("\n");
}

conteudoJanela.addEventListener("click", async (e) => {
  const opcao = e.target.closest("[data-variacao]");
  if (opcao && !opcao.disabled) {
    opcaoEscolhida = produtoAberto.variacoes.find((v) => v.id === Number(opcao.dataset.variacao));
    document.querySelectorAll("#opcoes .opcao").forEach((b) => b.classList.toggle("ativo", b === opcao));
    atualizarAcoes();
    return;
  }

  const canal = e.target.closest("[data-canal]");
  if (!canal || canal.disabled) return;
  const mensagem = montarMensagem();

  if (canal.dataset.canal === "whatsapp") {
    const numero = String(CFG.whatsapp).replace(/\D/g, "");
    window.open(`https://wa.me/${numero}?text=${encodeURIComponent(mensagem)}`, "_blank", "noopener");
  } else {
    // O Instagram não aceita mensagem pronta no link: copiamos o texto para a cliente colar.
    // A cópia começa antes de abrir a aba (senão o navegador pode bloquear um dos dois).
    const copia = navigator.clipboard
      ? navigator.clipboard.writeText(mensagem)
      : Promise.reject(new Error("sem clipboard"));
    const usuario = String(CFG.instagram).replace(/^@/, "");
    window.open(`https://ig.me/m/${encodeURIComponent(usuario)}`, "_blank", "noopener");
    try {
      await copia;
      toast("Mensagem copiada! É só colar na conversa do Instagram.");
    } catch {
      toast("Conte pra gente no Instagram qual produto você quer 💕");
    }
  }
});

// fechar a janela
janela.addEventListener("click", (e) => {
  if (e.target === janela || e.target.closest("[data-fechar]")) janela.close();
});
janela.addEventListener("close", () => {
  history.replaceState(null, "", location.pathname + location.search);
});

// link direto para um produto: site/#produto-12
function abrirProdutoDoLink() {
  const m = location.hash.match(/^#produto-(\d+)$/);
  if (m) abrirProduto(Number(m[1]));
}

// ---------- Rodapé ----------

function montarContatosRodape() {
  const el = document.getElementById("rodape-contatos");
  const partes = [];
  if (CFG.whatsapp) {
    const numero = String(CFG.whatsapp).replace(/\D/g, "");
    partes.push(`<a href="https://wa.me/${numero}" target="_blank" rel="noopener">WhatsApp</a>`);
  }
  if (CFG.instagram) {
    const usuario = String(CFG.instagram).replace(/^@/, "");
    partes.push(`<a href="https://instagram.com/${encodeURIComponent(usuario)}" target="_blank" rel="noopener">@${esc(usuario)}</a>`);
  }
  el.innerHTML = partes.join("");
}

iniciar();
