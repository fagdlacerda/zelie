// Vitrine: catálogo, filtros, janela do produto, sacola e envio do pedido.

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

// ---------- Regras de preço, foto e estoque ----------

// Opções escolhíveis = variações com tamanho ou cor.
function opcoesDoProduto(p) {
  return ordenarVariacoes(p.variacoes).filter((v) => v.tamanho || v.cor);
}

function precoDe(p, v) {
  return Number(v && v.preco !== null && v.preco !== undefined ? v.preco : p.preco);
}

// Fotos do produto (a 1ª é a principal). Se a opção escolhida tem foto, ela vem primeiro.
function fotosDe(p, v) {
  const doProduto = (p.fotos && p.fotos.length ? p.fotos : [p.foto_url]).filter(Boolean);
  const lista = v && v.foto_url ? [v.foto_url, ...doProduto] : [...doProduto];
  if (!lista.length) {
    const comFoto = ordenarVariacoes(p.variacoes).find((x) => x.foto_url && x.estoque > 0);
    if (comFoto) lista.push(comFoto.foto_url);
  }
  return [...new Set(lista)];
}

function fotoDe(p, v) {
  return fotosDe(p, v)[0] || null;
}

function estoqueTotal(p) {
  return (p.variacoes || []).reduce((soma, v) => soma + (v.estoque || 0), 0);
}

// Sem variação cadastrada = produto sem controle de estoque (sempre disponível).
function temEstoque(p) {
  return (p.variacoes || []).length === 0 || estoqueTotal(p) > 0;
}

// Preços das opções que ainda têm estoque (para o "a partir de").
function faixaDePreco(p) {
  const vs = (p.variacoes || []).filter((v) => v.estoque > 0);
  const precos = vs.length ? vs.map((v) => precoDe(p, v)) : [Number(p.preco)];
  return { min: Math.min(...precos), max: Math.max(...precos) };
}

function rotuloOpcoes(p, opcoes) {
  const temTamanho = opcoes.some((v) => v.tamanho);
  const temCor = opcoes.some((v) => v.cor);
  const nomeCor = p.rotulo_cor || "Cor";
  if (temTamanho && temCor) return `Tamanho · ${nomeCor}`;
  return temTamanho ? "Tamanho" : nomeCor;
}

// ---------- Carregamento ----------

async function iniciar() {
  montarContatosRodape();
  atualizarContadorSacola();

  if (!db) {
    grade.innerHTML = '<p class="aviso">O site ainda não foi configurado.<br>Preencha <code>frontend/public/js/config.js</code> com os dados do Supabase.</p>';
    return;
  }

  const [cats, prods] = await Promise.all([
    db.from("categorias").select("id, nome").order("nome"),
    db.from("produtos")
      .select("id, nome, preco, descricao, foto_url, fotos, categoria_id, rotulo_cor, categorias(nome), variacoes(id, tamanho, cor, estoque, preco, foto_url)")
      .eq("visivel", true)
      .order("id", { ascending: false }),
  ]);

  if (cats.error || prods.error) {
    console.error(cats.error || prods.error);
    grade.innerHTML = '<p class="aviso">Não foi possível carregar o catálogo agora. Tente de novo em instantes.</p>';
    return;
  }

  estado.categorias = cats.data;
  // na loja só entra o que tem preço e estoque
  estado.produtos = prods.data.filter((p) => Number(p.preco) > 0 && temEstoque(p));
  conciliarSacola();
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

  // filtro de tamanho só aparece dentro de uma categoria (P/M não se mistura com 30ml)
  const tamanhos = new Set();
  if (estado.categoria !== null) {
    produtosDaCategoria().forEach((p) =>
      (p.variacoes || []).forEach((v) => { if (v.tamanho && v.estoque > 0) tamanhos.add(v.tamanho); })
    );
  }
  const lista = [...tamanhos].sort(compararTamanhos);
  if (estado.tamanho && !tamanhos.has(estado.tamanho)) estado.tamanho = null;

  const elTam = document.getElementById("filtro-tamanhos");
  elTam.hidden = lista.length < 2;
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
  return lista;
}

document.getElementById("filtro-categorias").addEventListener("click", (e) => {
  const botao = e.target.closest("[data-categoria]");
  if (!botao) return;
  estado.categoria = botao.dataset.categoria ? Number(botao.dataset.categoria) : null;
  estado.tamanho = null;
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

function htmlFoto(url, nome) {
  return url
    ? `<img src="${esc(url)}" alt="${esc(nome)}" loading="lazy">`
    : `<div class="sem-foto" aria-hidden="true">${esc(nome.charAt(0).toUpperCase())}</div>`;
}

function htmlPreco(p) {
  const { min, max } = faixaDePreco(p);
  return min === max ? formatarPreco(min) : `<small>a partir de</small> ${formatarPreco(min)}`;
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
    const opcoes = opcoesDoProduto(p).filter((v) => v.estoque > 0);
    const resumo = opcoes.length > 1 ? `${opcoes.length} opções` : "";
    return `
      <button class="card" data-produto="${p.id}" type="button">
        <div class="card-foto">${htmlFoto(fotoDe(p), p.nome)}</div>
        <div class="card-info">
          <div class="card-categoria">${esc(p.categorias?.nome || "")}</div>
          <div class="card-nome">${esc(p.nome)}</div>
          <div class="card-preco">${htmlPreco(p)}</div>
          ${resumo ? `<div class="card-opcoes">${resumo}</div>` : ""}
        </div>
      </button>`;
  }).join("");
}

grade.addEventListener("click", (e) => {
  const card = e.target.closest("[data-produto]");
  if (card) abrirProduto(Number(card.dataset.produto));
});

// ---------- Janela do produto ----------

let produtoAberto = null;
let opcaoEscolhida = null;
let quantidade = 1;

function abrirProduto(id) {
  const p = estado.produtos.find((x) => x.id === id);
  if (!p) return;
  produtoAberto = p;
  opcaoEscolhida = null;
  quantidade = 1;

  const opcoes = opcoesDoProduto(p);
  const disponiveis = opcoes.filter((v) => v.estoque > 0);
  if (disponiveis.length === 1) opcaoEscolhida = disponiveis[0];

  conteudoJanela.innerHTML = `
    <div class="produto-detalhe">
      <div class="galeria" id="detalhe-foto"></div>
      <div class="detalhe-info">
        <div class="card-categoria">${esc(p.categorias?.nome || "")}</div>
        <h2 id="detalhe-nome">${esc(p.nome)}</h2>
        <div class="detalhe-preco" id="detalhe-preco"></div>
        ${p.descricao ? `<p class="detalhe-descricao">${esc(p.descricao)}</p>` : ""}
        ${opcoes.length ? `
          <div>
            <div class="rotulo-pequeno">${esc(rotuloOpcoes(p, opcoes))}</div>
            <div class="opcoes" id="opcoes" style="margin-top:8px">
              ${opcoes.map((v) => `
                <button type="button" class="opcao ${opcaoEscolhida?.id === v.id ? "ativo" : ""}"
                  data-variacao="${v.id}" ${v.estoque > 0 ? "" : 'disabled title="Esgotado"'}>
                  ${esc(rotuloVariacao(v))}
                </button>`).join("")}
            </div>
          </div>` : ""}
        <div class="estoque-info" id="estoque-info"></div>
        <div class="linha-quantidade">
          <span class="rotulo-pequeno">Quantidade</span>
          <div class="seletor-qtd">
            <button type="button" data-qtd="-1" aria-label="Diminuir">−</button>
            <span id="qtd-valor">1</span>
            <button type="button" data-qtd="1" aria-label="Aumentar">+</button>
          </div>
        </div>
        <div class="acoes">
          <button type="button" class="botao botao-principal" id="botao-adicionar">Adicionar à sacola</button>
          ${CFG.whatsapp ? htmlOpcaoPresente("presente-produto") : ""}
          ${CFG.whatsapp ? `<button type="button" class="botao botao-contorno" id="botao-pedir-direto">${ICONE_WHATSAPP} Pedir só este pelo WhatsApp</button>` : ""}
        </div>
      </div>
    </div>`;

  atualizarDetalhe();
  if (!janela.open) janela.showModal();
  history.replaceState(null, "", `#produto-${p.id}`);
}

function renderizarGaleria(fotos, nome) {
  const el = document.getElementById("detalhe-foto");
  if (fotos.length <= 1) {
    el.innerHTML = `<div class="card-foto">${htmlFoto(fotos[0], nome)}</div>`;
    return;
  }
  el.innerHTML = `
    <div class="galeria-trilho" tabindex="0" aria-label="Fotos do produto">
      ${fotos.map((f, i) => `<img src="${esc(f)}" alt="${esc(nome)} — foto ${i + 1}" ${i ? 'loading="lazy"' : ""}>`).join("")}
    </div>
    <div class="galeria-pontos">
      ${fotos.map((f, i) => `<button type="button" class="${i ? "" : "ativo"}" data-foto="${i}" aria-label="Foto ${i + 1}">
        <img src="${esc(f)}" alt="" loading="lazy"></button>`).join("")}
    </div>`;
  const trilho = el.querySelector(".galeria-trilho");
  trilho.addEventListener("scroll", () => {
    const i = Math.round(trilho.scrollLeft / trilho.clientWidth);
    el.querySelectorAll("[data-foto]").forEach((b, j) => b.classList.toggle("ativo", i === j));
  }, { passive: true });
}

function limiteQuantidade() {
  if (opcaoEscolhida) return opcaoEscolhida.estoque;
  return (produtoAberto.variacoes || []).length === 0 ? 99 : 0;
}

function atualizarDetalhe() {
  const p = produtoAberto;
  const opcoes = opcoesDoProduto(p);
  const precisaEscolher = opcoes.length > 0 && !opcaoEscolhida;

  // foto e preço acompanham a opção escolhida
  renderizarGaleria(fotosDe(p, opcaoEscolhida), p.nome);
  document.getElementById("detalhe-preco").innerHTML = opcaoEscolhida
    ? formatarPreco(precoDe(p, opcaoEscolhida))
    : htmlPreco(p);

  const limite = limiteQuantidade();
  quantidade = Math.max(1, Math.min(quantidade, limite || 1));
  document.getElementById("qtd-valor").textContent = quantidade;

  const info = document.getElementById("estoque-info");
  if (precisaEscolher) info.textContent = "Escolha uma opção acima.";
  else if (opcaoEscolhida && opcaoEscolhida.estoque <= 2) info.textContent =
    opcaoEscolhida.estoque === 1 ? "Última unidade!" : "Últimas unidades!";
  else info.textContent = "";

  document.getElementById("botao-adicionar").disabled = precisaEscolher;
  const direto = document.getElementById("botao-pedir-direto");
  if (direto) direto.disabled = precisaEscolher;
}

conteudoJanela.addEventListener("click", (e) => {
  const opcao = e.target.closest("[data-variacao]");
  if (opcao && !opcao.disabled) {
    opcaoEscolhida = produtoAberto.variacoes.find((v) => v.id === Number(opcao.dataset.variacao));
    document.querySelectorAll("#opcoes .opcao").forEach((b) => b.classList.toggle("ativo", b === opcao));
    atualizarDetalhe();
    return;
  }

  const pontoFoto = e.target.closest("[data-foto]");
  if (pontoFoto) {
    const trilho = document.querySelector("#detalhe-foto .galeria-trilho");
    trilho.scrollTo({ left: trilho.clientWidth * Number(pontoFoto.dataset.foto), behavior: "smooth" });
    return;
  }

  const botaoQtd = e.target.closest("[data-qtd]");
  if (botaoQtd) {
    const limite = limiteQuantidade();
    quantidade = Math.max(1, Math.min(quantidade + Number(botaoQtd.dataset.qtd), limite || 1));
    document.getElementById("qtd-valor").textContent = quantidade;
    if (Number(botaoQtd.dataset.qtd) > 0 && quantidade === limite && limite < 99) {
      toast(limite === 1 ? "Só temos 1 unidade desta opção." : `Só temos ${limite} unidades desta opção.`);
    }
    return;
  }

  if (e.target.closest("#botao-adicionar")) {
    adicionarNaSacola(produtoAberto, opcaoEscolhida, quantidade);
    janela.close();
    return;
  }

  if (e.target.closest("#botao-pedir-direto")) {
    const itens = [{ produto: produtoAberto, variacao: opcaoEscolhida, qtd: quantidade }];
    enviarWhatsApp(montarMensagem(itens));
  }
});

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

// ---------- Sacola ----------
// Guardada no navegador da cliente: [{ p: produto_id, v: variacao_id | null, q: quantidade }]

const CHAVE_SACOLA = "zelie-sacola";
let sacola = lerSacola();

function lerSacola() {
  try {
    const dados = JSON.parse(localStorage.getItem(CHAVE_SACOLA) || "[]");
    return Array.isArray(dados) ? dados : [];
  } catch {
    return [];
  }
}

function salvarSacola() {
  try { localStorage.setItem(CHAVE_SACOLA, JSON.stringify(sacola)); } catch { /* modo anônimo */ }
  atualizarContadorSacola();
}

// Liga cada item da sacola ao produto atual do catálogo (preço e estoque atualizados).
function itensDaSacola() {
  return sacola.map((item) => {
    const produto = estado.produtos.find((p) => p.id === item.p);
    const variacao = produto && item.v ? produto.variacoes.find((v) => v.id === item.v) : null;
    return { item, produto, variacao, qtd: item.q };
  }).filter((x) => x.produto && (x.item.v === null || x.variacao));
}

// Tira da sacola o que esgotou ou saiu do catálogo e ajusta quantidades ao estoque.
function conciliarSacola() {
  const antes = JSON.stringify(sacola);
  sacola = itensDaSacola()
    .map(({ item, variacao }) => ({ ...item, q: variacao ? Math.min(item.q, variacao.estoque) : item.q }))
    .filter((item) => item.q > 0);
  if (JSON.stringify(sacola) !== antes) salvarSacola();
}

function adicionarNaSacola(produto, variacao, qtd) {
  const vId = variacao ? variacao.id : null;
  const existente = sacola.find((i) => i.p === produto.id && i.v === vId);
  const limite = variacao ? variacao.estoque : 99;
  const atual = existente ? existente.q : 0;
  const nova = Math.min(atual + qtd, limite);
  if (existente) existente.q = nova;
  else sacola.push({ p: produto.id, v: vId, q: nova });
  salvarSacola();
  if (nova < atual + qtd) toast(`Adicionado! (limite de ${limite} pelo estoque)`);
  else toast("Adicionado à sacola 💕");
  animarBotaoSacola();
}

function atualizarContadorSacola() {
  const total = sacola.reduce((s, i) => s + i.q, 0);
  const el = document.getElementById("contador-sacola");
  el.textContent = total;
  el.hidden = total === 0;
  document.getElementById("botao-sacola").setAttribute("aria-label", `Sacola (${total} ${total === 1 ? "item" : "itens"})`);
}

function animarBotaoSacola() {
  const b = document.getElementById("botao-sacola");
  b.classList.remove("pulsar");
  void b.offsetWidth;
  b.classList.add("pulsar");
}

const janelaSacola = document.getElementById("janela-sacola");

document.getElementById("botao-sacola").addEventListener("click", () => {
  conciliarSacola();
  renderizarSacola();
  janelaSacola.showModal();
});

janelaSacola.addEventListener("click", (e) => {
  if (e.target === janelaSacola || e.target.closest("[data-fechar]")) { janelaSacola.close(); return; }

  const linha = e.target.closest("[data-item]");
  if (linha) {
    const [p, v] = linha.dataset.item.split(":").map((x) => (x === "" ? null : Number(x)));
    const item = sacola.find((i) => i.p === p && i.v === v);
    const dados = itensDaSacola().find((x) => x.item === item);
    if (item && e.target.closest("[data-mais]")) {
      const limite = dados?.variacao ? dados.variacao.estoque : 99;
      if (item.q < limite) item.q++;
      else toast("Não temos mais unidades desta opção.");
    }
    if (item && e.target.closest("[data-menos]")) item.q = Math.max(1, item.q - 1);
    if (item && e.target.closest("[data-remover]")) sacola = sacola.filter((i) => i !== item);
    salvarSacola();
    renderizarSacola();
    return;
  }

  const itens = itensDaSacola();
  if (!itens.length) return;
  if (e.target.closest("[data-enviar='whatsapp']")) enviarWhatsApp(montarMensagem(itens));
  if (e.target.closest("[data-enviar='instagram']")) enviarInstagram(montarMensagem(itens));
});

function renderizarSacola() {
  const corpo = document.getElementById("sacola-itens");
  const rodape = document.getElementById("sacola-rodape");
  const itens = itensDaSacola();

  if (!itens.length) {
    corpo.innerHTML = `
      <div class="sacola-vazia">
        <p class="script">Sua sacola está vazia</p>
        <p>Escolha seus favoritos no catálogo e eles aparecem aqui.</p>
        <button type="button" class="botao botao-contorno" data-fechar>Ver o catálogo</button>
      </div>`;
    rodape.hidden = true;
    return;
  }

  corpo.innerHTML = itens.map(({ produto, variacao, qtd, item }) => {
    const preco = precoDe(produto, variacao);
    return `
      <div class="sacola-item" data-item="${item.p}:${item.v ?? ""}">
        <div class="miniatura-tabela">${htmlFoto(fotoDe(produto, variacao), produto.nome)}</div>
        <div class="sacola-item-info">
          <strong>${esc(produto.nome)}</strong>
          ${variacao && rotuloVariacao(variacao) ? `<span class="item-meta">${esc(rotuloVariacao(variacao))}</span>` : ""}
          <span class="item-meta">${formatarPreco(preco)} cada</span>
          <div class="sacola-item-acoes">
            <div class="seletor-qtd seletor-qtd-pequeno">
              <button type="button" data-menos aria-label="Diminuir">−</button>
              <span>${qtd}</span>
              <button type="button" data-mais aria-label="Aumentar">+</button>
            </div>
            <button type="button" class="link-remover" data-remover>Remover</button>
          </div>
        </div>
        <div class="sacola-item-total">${formatarPreco(preco * qtd)}</div>
      </div>`;
  }).join("");

  const total = itens.reduce((s, x) => s + precoDe(x.produto, x.variacao) * x.qtd, 0);
  document.getElementById("sacola-total").textContent = formatarPreco(total);
  document.getElementById("sacola-presente").innerHTML = htmlOpcaoPresente("presente-sacola");
  document.getElementById("sacola-envio").innerHTML =
    (CFG.whatsapp ? `<button type="button" class="botao botao-whatsapp" data-enviar="whatsapp">${ICONE_WHATSAPP} Enviar pedido pelo WhatsApp</button>` : "") +
    (CFG.instagram ? `<button type="button" class="botao botao-instagram" data-enviar="instagram">${ICONE_INSTAGRAM} Enviar pedido pelo Instagram</button>` : "");
  rodape.hidden = false;
}

// ---------- Embalagem para presente ----------

const CHAVE_PRESENTE = "zelie-presente";
let querPresente = false;
try { querPresente = localStorage.getItem(CHAVE_PRESENTE) === "1"; } catch { /* sem storage */ }

function htmlOpcaoPresente(id) {
  return `<label class="opcao-presente" for="${id}">
    <input type="checkbox" id="${id}" data-presente ${querPresente ? "checked" : ""}>
    <span>🎁 Quero embalagem para presente</span></label>`;
}

document.addEventListener("change", (e) => {
  if (!e.target.matches("[data-presente]")) return;
  querPresente = e.target.checked;
  document.querySelectorAll("[data-presente]").forEach((c) => { c.checked = querPresente; });
  try { localStorage.setItem(CHAVE_PRESENTE, querPresente ? "1" : "0"); } catch { /* sem storage */ }
});

// ---------- Mensagem do pedido ----------

function montarMensagem(itens) {
  const linhas = ["Olá! Vim pelo site da Zeliê e quero fazer este pedido:", ""];
  let total = 0;
  itens.forEach(({ produto, variacao, qtd }) => {
    const preco = precoDe(produto, variacao);
    const opcao = variacao ? rotuloVariacao(variacao) : "";
    total += preco * qtd;
    linhas.push(`• ${qtd}x ${produto.nome}${opcao ? ` (${opcao})` : ""} — ${formatarPreco(preco * qtd)}`);
  });
  linhas.push("", `Total: ${formatarPreco(total)}`);
  if (querPresente) linhas.push("", "🎁 Quero embalagem para presente.");
  linhas.push("", "Pode confirmar a disponibilidade? 💕");
  return linhas.join("\n");
}

function enviarWhatsApp(mensagem) {
  const numero = String(CFG.whatsapp).replace(/\D/g, "");
  window.open(`https://wa.me/${numero}?text=${encodeURIComponent(mensagem)}`, "_blank", "noopener");
}

// O Instagram não permite que sites escrevam a mensagem: copiamos e explicamos como colar.
const janelaInstagram = document.getElementById("janela-instagram");

async function copiarTexto(texto) {
  try {
    await navigator.clipboard.writeText(texto);
    return true;
  } catch {
    // reserva para navegadores sem a API de área de transferência
    const area = document.getElementById("instagram-texto");
    area.focus();
    area.select();
    try { return document.execCommand("copy"); } catch { return false; }
  }
}

async function enviarInstagram(mensagem) {
  document.getElementById("instagram-texto").value = mensagem;
  if (janelaSacola.open) janelaSacola.close();
  janelaInstagram.showModal();
  const ok = await copiarTexto(mensagem);
  document.getElementById("instagram-status").textContent = ok
    ? "✓ Seu pedido foi copiado!"
    : "Copie o texto abaixo (segure em cima dele e toque em Copiar).";
}

janelaInstagram.addEventListener("click", async (e) => {
  if (e.target === janelaInstagram || e.target.closest("[data-fechar]")) { janelaInstagram.close(); return; }
  if (e.target.closest("#instagram-copiar")) {
    const ok = await copiarTexto(document.getElementById("instagram-texto").value);
    toast(ok ? "Copiado!" : "Não consegui copiar; selecione o texto e copie.", ok ? "ok" : "erro");
  }
  if (e.target.closest("#instagram-abrir")) {
    const usuario = String(CFG.instagram).replace(/^@/, "");
    window.open(`https://ig.me/m/${encodeURIComponent(usuario)}`, "_blank", "noopener");
  }
});

// ---------- Rodapé ----------

// 5562993060852 -> (62) 99306-0852
function formatarTelefone(digitos) {
  const local = digitos.startsWith("55") && digitos.length >= 12 ? digitos.slice(2) : digitos;
  const m = local.match(/^(\d{2})(\d{4,5})(\d{4})$/);
  return m ? `(${m[1]}) ${m[2]}-${m[3]}` : digitos;
}

function montarContatosRodape() {
  const el = document.getElementById("rodape-contatos");
  const partes = [];
  const usuario = String(CFG.instagram || "").replace(/^@/, "");
  if (usuario) {
    partes.push(`<a class="contato" href="https://instagram.com/${encodeURIComponent(usuario)}" target="_blank" rel="noopener">
      <span class="contato-icone">${ICONE_INSTAGRAM}</span>@${esc(usuario)}</a>`);
  }
  if (CFG.whatsapp) {
    const numero = String(CFG.whatsapp).replace(/\D/g, "");
    partes.push(`<a class="contato" href="https://wa.me/${numero}" target="_blank" rel="noopener">
      <span class="contato-icone">${ICONE_WHATSAPP}</span>${esc(formatarTelefone(numero))}</a>`);
  }
  if (partes.length) partes.push('<p class="tagline">Dúvidas e pedidos</p>');
  el.innerHTML = partes.join("");

  if (usuario) {
    document.getElementById("rodape-faixa-texto").textContent =
      `Postou? Marca a @${usuario} que a gente reposta.`;
    document.getElementById("rodape-faixa").hidden = false;
  }
}

iniciar();
