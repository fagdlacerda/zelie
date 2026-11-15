// Painel administrativo: login, cadastro/edição/exclusão de produtos e categorias.

const telas = ["config", "login", "sem-permissao", "painel"];
function mostrarTela(nome) {
  telas.forEach((t) => { document.getElementById(`tela-${t}`).hidden = t !== nome; });
}

let categorias = [];
let produtos = [];
let editando = null;      // produto sendo editado (null = novo)
let fotoNova = null;      // arquivo escolhido no formulário

// ---------- Início e login ----------

async function iniciar() {
  if (!db) { mostrarTela("config"); return; }

  const { data: { session } } = await db.auth.getSession();
  if (session) await entrar(session.user);
  else mostrarTela("login");

  db.auth.onAuthStateChange((evento) => {
    if (evento === "SIGNED_OUT") mostrarTela("login");
  });
}

document.getElementById("form-login").addEventListener("submit", async (e) => {
  e.preventDefault();
  const erro = document.getElementById("login-erro");
  const botao = e.submitter;
  erro.textContent = "";
  botao.disabled = true;

  const { data, error } = await db.auth.signInWithPassword({
    email: document.getElementById("login-email").value.trim(),
    password: document.getElementById("login-senha").value,
  });

  botao.disabled = false;
  if (error) {
    erro.textContent = error.message.includes("Invalid login")
      ? "E-mail ou senha incorretos."
      : `Não foi possível entrar: ${error.message}`;
    return;
  }
  await entrar(data.user);
});

async function entrar(usuario) {
  const { data: ehAdmin, error } = await db.rpc("is_admin");
  if (error) {
    console.error(error);
    document.getElementById("email-sem-permissao").textContent = usuario.email;
    document.getElementById("sql-admin").textContent =
      "-- A função is_admin() não foi encontrada.\n-- Rode primeiro o arquivo backend/supabase_setup.sql inteiro.";
    mostrarTela("sem-permissao");
    return;
  }
  if (!ehAdmin) {
    document.getElementById("email-sem-permissao").textContent = usuario.email;
    document.getElementById("sql-admin").textContent =
      `insert into admins (user_id) values ('${usuario.id}');`;
    mostrarTela("sem-permissao");
    return;
  }
  document.getElementById("email-logado").textContent = usuario.email;
  mostrarTela("painel");
  await carregar();
}

document.querySelectorAll("[data-sair]").forEach((b) =>
  b.addEventListener("click", async () => {
    await db.auth.signOut();
    mostrarTela("login");
  })
);

// ---------- Dados ----------

async function carregar() {
  const [cats, prods] = await Promise.all([
    db.from("categorias").select("id, nome").order("nome"),
    db.from("produtos")
      .select("id, nome, preco, descricao, foto_url, categoria_id, categorias(nome), variacoes(id, tamanho, cor, estoque)")
      .order("id", { ascending: false }),
  ]);
  if (cats.error || prods.error) {
    console.error(cats.error || prods.error);
    toast("Erro ao carregar os dados. Veja se o supabase_setup.sql foi rodado.", "erro");
    return;
  }
  categorias = cats.data;
  produtos = prods.data;
  renderizarProdutos();
  renderizarCategorias();
}

// ---------- Abas ----------

document.querySelector(".abas").addEventListener("click", (e) => {
  const botao = e.target.closest("[data-aba]");
  if (!botao) return;
  document.querySelectorAll("[data-aba]").forEach((b) => b.classList.toggle("ativo", b === botao));
  document.getElementById("aba-produtos").hidden = botao.dataset.aba !== "produtos";
  document.getElementById("aba-categorias").hidden = botao.dataset.aba !== "categorias";
});

// ---------- Lista de produtos ----------

function miniatura(p) {
  return p.foto_url
    ? `<img src="${esc(p.foto_url)}" alt="" loading="lazy">`
    : `<div class="sem-foto">${esc(p.nome.charAt(0).toUpperCase())}</div>`;
}

function resumoEstoque(p) {
  const vs = ordenarVariacoes(p.variacoes);
  if (vs.length === 0) return "sem estoque cadastrado";
  return vs.map((v) => `${rotuloVariacao(v) || "un."}: ${v.estoque}`).join(" · ");
}

function renderizarProdutos() {
  const el = document.getElementById("lista-produtos");
  if (produtos.length === 0) {
    el.innerHTML = '<p class="vazio">Nenhum produto ainda. Clique em <strong>+ Novo produto</strong>.</p>';
    return;
  }
  el.innerHTML = produtos.map((p) => `
    <div class="item-admin">
      <div class="miniatura">${miniatura(p)}</div>
      <div>
        <h3>${esc(p.nome)}</h3>
        <div class="item-meta">${esc(p.categorias?.nome || "Sem categoria")} · ${formatarPreco(p.preco)}</div>
        <div class="item-meta">${esc(resumoEstoque(p))}</div>
      </div>
      <div class="item-acoes">
        <button class="botao botao-contorno botao-pequeno" type="button" data-editar="${p.id}">Editar</button>
        <button class="botao botao-perigo botao-pequeno" type="button" data-excluir="${p.id}">Excluir</button>
      </div>
    </div>`).join("");
}

document.getElementById("lista-produtos").addEventListener("click", async (e) => {
  const editar = e.target.closest("[data-editar]");
  if (editar) { abrirFormulario(produtos.find((p) => p.id === Number(editar.dataset.editar))); return; }

  const excluir = e.target.closest("[data-excluir]");
  if (!excluir) return;
  const p = produtos.find((x) => x.id === Number(excluir.dataset.excluir));

  // primeiro clique pede confirmação, segundo clique exclui
  if (excluir.dataset.confirmar !== "1") {
    excluir.dataset.confirmar = "1";
    excluir.textContent = "Confirmar exclusão?";
    setTimeout(() => {
      if (excluir.isConnected) { excluir.dataset.confirmar = ""; excluir.textContent = "Excluir"; }
    }, 4000);
    return;
  }

  excluir.disabled = true;
  const { error } = await db.from("produtos").delete().eq("id", p.id);
  if (error) {
    console.error(error);
    toast(`Não foi possível excluir: ${error.message}`, "erro");
    excluir.disabled = false;
    return;
  }
  await apagarFoto(p.foto_url);
  toast(`"${p.nome}" excluído.`);
  await carregar();
});

// ---------- Formulário de produto ----------

const janelaForm = document.getElementById("janela-form");
const listaVariacoes = document.getElementById("lista-variacoes");
const previewFoto = document.getElementById("foto-preview");

document.getElementById("botao-novo").addEventListener("click", () => abrirFormulario(null));

function abrirFormulario(produto) {
  if (categorias.length === 0) {
    toast("Cadastre uma categoria antes (aba Categorias).", "erro");
    return;
  }
  editando = produto;
  fotoNova = null;

  document.getElementById("titulo-form").textContent = produto ? "Editar produto" : "Novo produto";
  document.getElementById("p-nome").value = produto?.nome || "";
  document.getElementById("p-preco").value = produto ? Number(produto.preco).toFixed(2) : "";
  document.getElementById("p-descricao").value = produto?.descricao || "";
  document.getElementById("p-foto").value = "";
  document.getElementById("form-erro").textContent = "";

  const select = document.getElementById("p-categoria");
  select.innerHTML = '<option value="">Escolha…</option>' +
    categorias.map((c) => `<option value="${c.id}">${esc(c.nome)}</option>`).join("");
  select.value = produto?.categoria_id ?? "";

  mostrarPreview(produto?.foto_url || null);

  listaVariacoes.innerHTML = "";
  ordenarVariacoes(produto?.variacoes).forEach((v) => adicionarLinha(v));

  janelaForm.showModal();
  document.getElementById("p-nome").focus();
}

function mostrarPreview(url) {
  previewFoto.hidden = !url;
  previewFoto.innerHTML = url ? `<img src="${esc(url)}" alt="Prévia da foto">` : "";
}

document.getElementById("p-foto").addEventListener("change", (e) => {
  const arquivo = e.target.files[0];
  if (!arquivo) { fotoNova = null; mostrarPreview(editando?.foto_url || null); return; }
  if (arquivo.size > 5 * 1024 * 1024) {
    toast("Foto muito grande (máx. 5 MB).", "erro");
    e.target.value = "";
    return;
  }
  fotoNova = arquivo;
  mostrarPreview(URL.createObjectURL(arquivo));
});

function adicionarLinha(v = {}) {
  const linha = document.createElement("div");
  linha.className = "linha-variacao";
  if (v.id) linha.dataset.id = v.id;
  linha.innerHTML = `
    <input placeholder="P" aria-label="Tamanho" data-campo="tamanho" value="${esc(v.tamanho || "")}">
    <input placeholder="Nude 02" aria-label="Cor" data-campo="cor" value="${esc(v.cor || "")}">
    <input type="number" min="0" step="1" aria-label="Estoque" data-campo="estoque" value="${v.estoque ?? 0}">
    <button type="button" class="remover-linha" aria-label="Remover linha" title="Remover">×</button>`;
  listaVariacoes.appendChild(linha);
}

document.getElementById("add-variacao").addEventListener("click", () => adicionarLinha());
document.getElementById("add-ppmg").addEventListener("click", () => {
  // remove linhas totalmente vazias antes de adicionar
  listaVariacoes.querySelectorAll(".linha-variacao:not([data-id])").forEach((l) => {
    const vazio = [...l.querySelectorAll('[data-campo="tamanho"], [data-campo="cor"]')].every((i) => !i.value.trim());
    if (vazio) l.remove();
  });
  ["P", "M", "G"].forEach((t) => adicionarLinha({ tamanho: t, estoque: 0 }));
});

listaVariacoes.addEventListener("click", (e) => {
  if (e.target.closest(".remover-linha")) e.target.closest(".linha-variacao").remove();
});

janelaForm.addEventListener("click", (e) => {
  if (e.target === janelaForm || e.target.closest("[data-fechar]")) janelaForm.close();
});

function lerVariacoesDoForm() {
  return [...listaVariacoes.querySelectorAll(".linha-variacao")].map((l) => ({
    id: l.dataset.id ? Number(l.dataset.id) : null,
    tamanho: l.querySelector('[data-campo="tamanho"]').value.trim().toUpperCase() || null,
    cor: l.querySelector('[data-campo="cor"]').value.trim() || null,
    estoque: Math.max(0, parseInt(l.querySelector('[data-campo="estoque"]').value, 10) || 0),
  }));
}

document.getElementById("form-produto").addEventListener("submit", async (e) => {
  e.preventDefault();
  const erro = document.getElementById("form-erro");
  erro.textContent = "";

  const nome = document.getElementById("p-nome").value.trim();
  const preco = Number(document.getElementById("p-preco").value.replace(",", "."));
  const categoria_id = Number(document.getElementById("p-categoria").value) || null;
  const descricao = document.getElementById("p-descricao").value.trim() || null;
  const variacoes = lerVariacoesDoForm();

  if (!nome) { erro.textContent = "Preencha o nome."; return; }
  if (!(preco > 0)) { erro.textContent = "Preencha um preço válido."; return; }
  if (!categoria_id) { erro.textContent = "Escolha a categoria."; return; }

  const semOpcao = variacoes.filter((v) => !v.tamanho && !v.cor);
  if (semOpcao.length > 0 && variacoes.length > 1) {
    erro.textContent = "Cada linha precisa de tamanho ou cor (ou deixe só uma linha, para produto sem variação).";
    return;
  }
  const chaves = variacoes.map((v) => `${v.tamanho}|${v.cor}`);
  if (new Set(chaves).size !== chaves.length) {
    erro.textContent = "Há linhas repetidas (mesmo tamanho e cor).";
    return;
  }

  const botao = document.getElementById("botao-salvar");
  botao.disabled = true;
  botao.textContent = "Salvando…";

  try {
    await salvarProduto({ nome, preco, categoria_id, descricao }, variacoes);
    janelaForm.close();
    toast(editando ? "Produto atualizado." : "Produto cadastrado!");
    await carregar();
  } catch (err) {
    console.error(err);
    erro.textContent = `Erro ao salvar: ${err.message || err}`;
  } finally {
    botao.disabled = false;
    botao.textContent = "Salvar";
  }
});

async function salvarProduto(dados, variacoes) {
  // 1) foto
  let foto_url = editando?.foto_url || null;
  const fotoAntiga = foto_url;
  if (fotoNova) foto_url = await enviarFoto(fotoNova);

  // 2) produto
  let id = editando?.id;
  if (id) {
    const { error } = await db.from("produtos").update({ ...dados, foto_url }).eq("id", id);
    if (error) throw error;
  } else {
    const { data, error } = await db.from("produtos").insert({ ...dados, foto_url }).select("id").single();
    if (error) throw error;
    id = data.id;
  }

  // 3) variações: atualiza as que existiam, cria as novas, apaga as removidas
  const idsMantidos = new Set(variacoes.filter((v) => v.id).map((v) => v.id));
  const removidas = (editando?.variacoes || []).filter((v) => !idsMantidos.has(v.id)).map((v) => v.id);

  if (removidas.length) {
    const { error } = await db.from("variacoes").delete().in("id", removidas);
    if (error) throw error;
  }
  for (const v of variacoes.filter((x) => x.id)) {
    const { error } = await db.from("variacoes")
      .update({ tamanho: v.tamanho, cor: v.cor, estoque: v.estoque }).eq("id", v.id);
    if (error) throw error;
  }
  const novas = variacoes.filter((v) => !v.id)
    .map((v) => ({ produto_id: id, tamanho: v.tamanho, cor: v.cor, estoque: v.estoque }));
  if (novas.length) {
    const { error } = await db.from("variacoes").insert(novas);
    if (error) throw error;
  }

  // 4) apaga a foto antiga se foi trocada
  if (fotoNova && fotoAntiga) await apagarFoto(fotoAntiga);
}

// ---------- Fotos (Supabase Storage) ----------

async function enviarFoto(arquivo) {
  const extensao = (arquivo.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
  const caminho = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extensao}`;
  const { error } = await db.storage.from(BUCKET_FOTOS)
    .upload(caminho, arquivo, { cacheControl: "31536000", contentType: arquivo.type });
  if (error) throw new Error(`falha ao enviar a foto (${error.message})`);
  return db.storage.from(BUCKET_FOTOS).getPublicUrl(caminho).data.publicUrl;
}

async function apagarFoto(url) {
  const marcador = `/object/public/${BUCKET_FOTOS}/`;
  if (!url || !url.includes(marcador)) return;
  const caminho = decodeURIComponent(url.split(marcador)[1]);
  const { error } = await db.storage.from(BUCKET_FOTOS).remove([caminho]);
  if (error) console.warn("Não foi possível apagar a foto antiga:", error);
}

// ---------- Categorias ----------

function renderizarCategorias() {
  const el = document.getElementById("lista-categorias");
  if (categorias.length === 0) {
    el.innerHTML = '<p class="vazio">Nenhuma categoria ainda.</p>';
    return;
  }
  el.innerHTML = categorias.map((c) => {
    const qtd = produtos.filter((p) => p.categoria_id === c.id).length;
    return `
      <div class="item-admin" style="grid-template-columns: 1fr auto">
        <div>
          <h3>${esc(c.nome)}</h3>
          <div class="item-meta">${qtd} produto${qtd === 1 ? "" : "s"}</div>
        </div>
        <div class="item-acoes">
          <button class="botao botao-perigo botao-pequeno" type="button" data-excluir-categoria="${c.id}"
            ${qtd > 0 ? 'disabled title="Mova ou exclua os produtos desta categoria antes"' : ""}>Excluir</button>
        </div>
      </div>`;
  }).join("");
}

document.getElementById("form-categoria").addEventListener("submit", async (e) => {
  e.preventDefault();
  const input = document.getElementById("nova-categoria");
  const nome = input.value.trim();
  if (!nome) return;
  if (categorias.some((c) => c.nome.toLowerCase() === nome.toLowerCase())) {
    toast("Essa categoria já existe.", "erro");
    return;
  }
  const { error } = await db.from("categorias").insert({ nome });
  if (error) { toast(`Erro: ${error.message}`, "erro"); return; }
  input.value = "";
  toast(`Categoria "${nome}" criada.`);
  await carregar();
});

document.getElementById("lista-categorias").addEventListener("click", async (e) => {
  const botao = e.target.closest("[data-excluir-categoria]");
  if (!botao || botao.disabled) return;
  const { error } = await db.from("categorias").delete().eq("id", Number(botao.dataset.excluirCategoria));
  if (error) {
    toast(error.code === "23503"
      ? "Ainda há produtos nessa categoria."
      : `Erro: ${error.message}`, "erro");
    return;
  }
  toast("Categoria excluída.");
  await carregar();
});

iniciar();
