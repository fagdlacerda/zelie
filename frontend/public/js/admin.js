// Painel administrativo: produtos, estoque (planilha), vendas e categorias.

const telas = ["config", "login", "sem-permissao", "painel"];
function mostrarTela(nome) {
  telas.forEach((t) => { document.getElementById(`tela-${t}`).hidden = t !== nome; });
}

let categorias = [];
let produtos = [];
let custosProduto = new Map();   // produto_id -> custo (padrão do produto)
let custosVariacao = new Map();  // variacao_id -> custo (sobrepõe o do produto)
let vendas = [];
let editando = null;             // produto sendo editado (null = novo)
let fotosForm = [];             // fotos no formulário: { url } (já enviada) ou { arquivo, previa } (nova)

// ---------- Utilidades ----------

function precoDe(p, v) {
  return Number(v && v.preco !== null && v.preco !== undefined ? v.preco : p.preco);
}

function custoDe(p, v) {
  if (v && custosVariacao.has(v.id)) return custosVariacao.get(v.id);
  return custosProduto.has(p.id) ? custosProduto.get(p.id) : null;
}

function estoqueTotal(p) {
  if (!p.variacoes || p.variacoes.length === 0) return null; // estoque não controlado
  return p.variacoes.reduce((s, v) => s + (v.estoque || 0), 0);
}

function calcularLucro(preco, custo) {
  if (!(preco > 0) || custo === null || custo === undefined || isNaN(custo)) return null;
  const lucro = preco - custo;
  return { lucro, margem: (lucro / preco) * 100 };
}

function formatarPct(valor) {
  return `${valor.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;
}

function classeMargem(margem) {
  if (margem === null || margem === undefined) return "";
  if (margem < 20) return "margem-baixa";
  if (margem < 40) return "margem-media";
  return "margem-boa";
}

function lerNumero(input) {
  const texto = String(input.value).trim().replace(",", ".");
  return texto === "" ? null : Number(texto);
}

function dataLocal(d = new Date()) {
  const z = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
}

function formatarData(iso) {
  const [a, m, d] = iso.split("-");
  return `${d}/${m}/${a}`;
}

function miniatura(url, nome) {
  return url
    ? `<img src="${esc(url)}" alt="" loading="lazy">`
    : `<div class="sem-foto">${esc((nome || "?").charAt(0).toUpperCase())}</div>`;
}

function fotosDoProduto(p) {
  return (p.fotos && p.fotos.length ? p.fotos : [p.foto_url]).filter(Boolean);
}

function fotoDoProduto(p) {
  return fotosDoProduto(p)[0] || (p.variacoes || []).map((v) => v.foto_url).find(Boolean) || null;
}

function baixarCSV(nomeArquivo, cabecalho, linhas) {
  const campo = (t) => {
    const s = String(t ?? "");
    return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  // ";" e vírgula decimal: abre direto no Excel em português
  const csv = "﻿" + [cabecalho, ...linhas].map((l) => l.map(campo).join(";")).join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = nomeArquivo;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const numCSV = (v) => (v === null || v === undefined || isNaN(v) ? "" : Number(v).toFixed(2).replace(".", ","));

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
  if (error || !ehAdmin) {
    if (error) console.error(error);
    document.getElementById("email-sem-permissao").textContent = usuario.email;
    document.getElementById("sql-admin").textContent = error
      ? "-- A função is_admin() não foi encontrada.\n-- Rode primeiro o arquivo backend/supabase_setup.sql inteiro."
      : `insert into admins (user_id) values ('${usuario.id}');`;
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
  const [cats, prods, custP, custV] = await Promise.all([
    db.from("categorias").select("id, nome").order("nome"),
    db.from("produtos")
      .select("id, nome, preco, descricao, foto_url, fotos, categoria_id, visivel, rotulo_cor, categorias(nome), variacoes(id, tamanho, cor, estoque, preco, foto_url)")
      .order("nome"),
    db.from("custos").select("produto_id, preco_custo"),
    db.from("custos_variacoes").select("variacao_id, preco_custo"),
  ]);
  const erro = cats.error || prods.error || custP.error || custV.error;
  if (erro) {
    console.error(erro);
    toast("Erro ao carregar. Rode o supabase_setup.sql atualizado no Supabase.", "erro");
    return;
  }
  categorias = cats.data;
  produtos = prods.data;
  custosProduto = new Map(custP.data.map((c) => [c.produto_id, Number(c.preco_custo)]));
  custosVariacao = new Map(custV.data.map((c) => [c.variacao_id, Number(c.preco_custo)]));

  renderizarProdutos();
  renderizarPlanilha();
  renderizarCategorias();
  if (!document.getElementById("aba-vendas").hidden) await carregarVendas();
}

// ---------- Abas ----------

document.querySelector(".abas").addEventListener("click", async (e) => {
  const botao = e.target.closest("[data-aba]");
  if (!botao) return;
  document.querySelectorAll("[data-aba]").forEach((b) => b.classList.toggle("ativo", b === botao));
  ["produtos", "planilha", "vendas", "categorias"].forEach((aba) => {
    document.getElementById(`aba-${aba}`).hidden = botao.dataset.aba !== aba;
  });
  if (botao.dataset.aba === "vendas") await carregarVendas();
});

// ---------- Lista de produtos ----------

function resumoEstoque(p) {
  const vs = ordenarVariacoes(p.variacoes);
  if (vs.length === 0) return "sem controle de estoque";
  return vs.map((v) => `${rotuloVariacao(v) || "un."}: ${v.estoque}`).join(" · ");
}

function faixaPreco(p) {
  const precos = (p.variacoes || []).length ? p.variacoes.map((v) => precoDe(p, v)) : [Number(p.preco)];
  const min = Math.min(...precos), max = Math.max(...precos);
  if (!(max > 0)) return "sem preço";
  return min === max ? formatarPreco(min) : `${formatarPreco(min)} a ${formatarPreco(max)}`;
}

function renderizarProdutos() {
  const el = document.getElementById("lista-produtos");
  const busca = document.getElementById("busca-produtos").value.trim().toLowerCase();
  const filtro = document.getElementById("filtro-produtos").value;

  const lista = produtos.filter((p) => {
    if (busca && !p.nome.toLowerCase().includes(busca)) return false;
    if (filtro === "visiveis") return p.visivel;
    if (filtro === "ocultos") return !p.visivel;
    if (filtro === "esgotados") return estoqueTotal(p) === 0;
    return true;
  });

  if (produtos.length === 0) {
    el.innerHTML = '<p class="vazio">Nenhum produto ainda. Clique em <strong>+ Novo produto</strong>.</p>';
    return;
  }
  if (lista.length === 0) {
    el.innerHTML = '<p class="vazio">Nenhum produto com esse filtro.</p>';
    return;
  }

  el.innerHTML = lista.map((p) => {
    const total = estoqueTotal(p);
    const selos = [];
    if (!p.visivel) selos.push('<span class="selo-admin oculto">Escondido</span>');
    if (!(Number(p.preco) > 0)) selos.push('<span class="selo-admin alerta">Sem preço</span>');
    if (total === 0) selos.push('<span class="selo-admin alerta">Esgotado</span>');
    return `
      <div class="item-admin ${p.visivel ? "" : "item-oculto"}">
        <div class="miniatura">${miniatura(fotoDoProduto(p), p.nome)}</div>
        <div>
          <h3>${esc(p.nome)} ${selos.join(" ")}</h3>
          <div class="item-meta">${esc(p.categorias?.nome || "Sem categoria")} · ${faixaPreco(p)}</div>
          <div class="item-meta">${esc(resumoEstoque(p))}</div>
        </div>
        <div class="item-acoes">
          <button class="botao botao-contorno botao-pequeno" type="button" data-editar="${p.id}">Editar</button>
          <button class="botao botao-contorno botao-pequeno" type="button" data-visivel="${p.id}">${p.visivel ? "Esconder" : "Mostrar na loja"}</button>
          <button class="botao botao-perigo botao-pequeno" type="button" data-excluir="${p.id}">Excluir</button>
        </div>
      </div>`;
  }).join("");
}

document.getElementById("busca-produtos").addEventListener("input", renderizarProdutos);
document.getElementById("filtro-produtos").addEventListener("change", renderizarProdutos);

function confirmarComSegundoClique(botao, textoConfirmar) {
  if (botao.dataset.confirmar === "1") return true;
  const original = botao.textContent;
  botao.dataset.confirmar = "1";
  botao.textContent = textoConfirmar;
  setTimeout(() => {
    if (botao.isConnected) { botao.dataset.confirmar = ""; botao.textContent = original; }
  }, 4000);
  return false;
}

document.getElementById("lista-produtos").addEventListener("click", async (e) => {
  const editar = e.target.closest("[data-editar]");
  if (editar) { abrirFormulario(produtos.find((p) => p.id === Number(editar.dataset.editar))); return; }

  const vis = e.target.closest("[data-visivel]");
  if (vis) {
    const p = produtos.find((x) => x.id === Number(vis.dataset.visivel));
    if (!p.visivel && !(Number(p.preco) > 0)) {
      toast("Defina o preço de venda antes de mostrar na loja (botão Editar).", "erro");
      return;
    }
    vis.disabled = true;
    const { error } = await db.from("produtos").update({ visivel: !p.visivel }).eq("id", p.id);
    if (error) { toast(`Erro: ${error.message}`, "erro"); vis.disabled = false; return; }
    toast(p.visivel ? `"${p.nome}" escondido da loja.` : `"${p.nome}" agora aparece na loja.`);
    await carregar();
    return;
  }

  const excluir = e.target.closest("[data-excluir]");
  if (!excluir) return;
  if (!confirmarComSegundoClique(excluir, "Confirmar exclusão?")) return;
  const p = produtos.find((x) => x.id === Number(excluir.dataset.excluir));
  excluir.disabled = true;
  const { error } = await db.from("produtos").delete().eq("id", p.id);
  if (error) {
    console.error(error);
    toast(`Não foi possível excluir: ${error.message}`, "erro");
    excluir.disabled = false;
    return;
  }
  for (const url of fotosDoProduto(p)) await apagarFoto(url);
  for (const v of p.variacoes || []) await apagarFoto(v.foto_url);
  toast(`"${p.nome}" excluído.`);
  await carregar();
});

// ---------- Estoque (planilha, uma linha por opção) ----------

const planilha = { busca: "", categoria: "", campo: "nome", direcao: 1 };

const COLUNAS = [
  { campo: "foto", titulo: "", ordenavel: false },
  { campo: "nome", titulo: "Produto" },
  { campo: "opcao", titulo: "Opção" },
  { campo: "categoria", titulo: "Categoria" },
  { campo: "estoque", titulo: "Estoque", num: true },
  { campo: "custo", titulo: "Custo", num: true },
  { campo: "preco", titulo: "Venda", num: true },
  { campo: "lucro", titulo: "Lucro/un.", num: true },
  { campo: "margem", titulo: "Margem", num: true },
  { campo: "valorCusto", titulo: "Estoque a custo", num: true },
  { campo: "valorVenda", titulo: "Estoque a venda", num: true },
];

function linhasPlanilha() {
  const linhas = [];
  produtos.forEach((p) => {
    const vs = ordenarVariacoes(p.variacoes);
    const alvos = vs.length ? vs : [null];
    alvos.forEach((v) => {
      const preco = precoDe(p, v);
      const custo = custoDe(p, v);
      const estoque = v ? v.estoque : null;
      const conta = calcularLucro(preco, custo);
      linhas.push({
        p, v,
        foto: (v && v.foto_url) || fotoDoProduto(p),
        nome: p.nome,
        opcao: v ? rotuloVariacao(v) : "",
        categoria: p.categorias?.nome || "",
        estoque,
        custo,
        preco: preco > 0 ? preco : null,
        lucro: conta ? conta.lucro : null,
        margem: conta ? conta.margem : null,
        valorCusto: custo !== null && estoque !== null ? custo * estoque : null,
        valorVenda: estoque !== null && preco > 0 ? preco * estoque : null,
      });
    });
  });
  return linhas;
}

function linhasFiltradas() {
  const busca = planilha.busca.trim().toLowerCase();
  const linhas = linhasPlanilha().filter((l) =>
    (!busca || `${l.nome} ${l.opcao}`.toLowerCase().includes(busca)) &&
    (!planilha.categoria || String(l.p.categoria_id) === planilha.categoria)
  );
  const { campo, direcao } = planilha;
  linhas.sort((a, b) => {
    const va = a[campo], vb = b[campo];
    if ((va === null || va === "") && (vb === null || vb === "")) return 0;
    if (va === null || va === "") return 1;   // vazios sempre no fim
    if (vb === null || vb === "") return -1;
    if (typeof va === "string") return va.localeCompare(vb, "pt-BR", { numeric: true }) * direcao ||
      a.opcao.localeCompare(b.opcao, "pt-BR", { numeric: true });
    return (va - vb) * direcao;
  });
  return linhas;
}

function renderizarPlanilha() {
  const select = document.getElementById("categoria-planilha");
  const atual = planilha.categoria;
  select.innerHTML = '<option value="">Todas as categorias</option>' +
    categorias.map((c) => `<option value="${c.id}">${esc(c.nome)}</option>`).join("");
  select.value = atual;

  const linhas = linhasFiltradas();
  renderizarResumoEstoque(linhas);

  const tabela = document.getElementById("tabela-planilha");
  const cabecalho = COLUNAS.map((c) => {
    if (c.ordenavel === false) return `<th class="col-foto"></th>`;
    const ativa = planilha.campo === c.campo;
    const seta = ativa ? (planilha.direcao === 1 ? " ▲" : " ▼") : "";
    return `<th class="${c.num ? "num" : ""}" data-ordenar="${c.campo}" tabindex="0"
      aria-sort="${ativa ? (planilha.direcao === 1 ? "ascending" : "descending") : "none"}">${c.titulo}${seta}</th>`;
  }).join("");

  if (linhas.length === 0) {
    tabela.innerHTML = `<thead><tr>${cabecalho}</tr></thead>
      <tbody><tr><td colspan="${COLUNAS.length}" class="vazio">Nenhum produto encontrado.</td></tr></tbody>`;
    return;
  }

  const vazio = '<span class="sem-valor">—</span>';
  const corpo = linhas.map((l) => `
    <tr data-editar-linha="${l.p.id}" tabindex="0" class="${l.p.visivel ? "" : "linha-oculta"}">
      <td class="col-foto"><div class="miniatura-tabela">${miniatura(l.foto, l.nome)}</div></td>
      <td class="col-nome">${esc(l.nome)}${l.p.visivel ? "" : ' <span class="selo-admin oculto">Escondido</span>'}</td>
      <td>${esc(l.opcao) || vazio}</td>
      <td>${esc(l.categoria) || vazio}</td>
      <td class="num">${l.estoque === null ? vazio : `<strong class="${l.estoque === 0 ? "zerado" : ""}">${l.estoque}</strong>`}</td>
      <td class="num">${l.custo !== null ? formatarPreco(l.custo) : vazio}</td>
      <td class="num">${l.preco !== null ? formatarPreco(l.preco) : vazio}</td>
      <td class="num ${l.lucro !== null && l.lucro < 0 ? "margem-baixa" : ""}">${l.lucro !== null ? formatarPreco(l.lucro) : vazio}</td>
      <td class="num"><span class="etiqueta-margem ${classeMargem(l.margem)}">${l.margem !== null ? formatarPct(l.margem) : "—"}</span></td>
      <td class="num">${l.valorCusto !== null ? formatarPreco(l.valorCusto) : vazio}</td>
      <td class="num">${l.valorVenda !== null ? formatarPreco(l.valorVenda) : vazio}</td>
    </tr>`).join("");

  tabela.innerHTML = `<thead><tr>${cabecalho}</tr></thead><tbody>${corpo}</tbody>`;
}

function renderizarResumoEstoque(linhas) {
  let pecas = 0, investido = 0, venda = 0, lucroPotencial = 0, semCusto = 0, zeradas = 0;
  linhas.forEach((l) => {
    if (l.estoque !== null) {
      pecas += l.estoque;
      if (l.estoque === 0) zeradas++;
      if (l.valorVenda !== null) venda += l.valorVenda;
    }
    if (l.custo === null) semCusto++;
    if (l.valorCusto !== null) {
      investido += l.valorCusto;
      if (l.lucro !== null) lucroPotencial += l.lucro * l.estoque;
    }
  });

  document.getElementById("resumo-planilha").innerHTML = `
    <div class="resumo-item"><span>Peças em estoque</span><strong>${pecas}</strong></div>
    <div class="resumo-item"><span>Investido no estoque</span><strong>${formatarPreco(investido)}</strong></div>
    <div class="resumo-item"><span>Estoque a preço de venda</span><strong>${formatarPreco(venda)}</strong></div>
    <div class="resumo-item"><span>Lucro se vender tudo</span><strong>${formatarPreco(lucroPotencial)}</strong></div>
    <div class="resumo-item"><span>Opções esgotadas</span><strong>${zeradas}</strong></div>
    ${semCusto ? `<p class="campo-ajuda resumo-aviso">${semCusto} linha${semCusto === 1 ? "" : "s"} sem preço de custo: fora das contas de investimento e lucro.</p>` : ""}`;
}

document.getElementById("busca-planilha").addEventListener("input", (e) => {
  planilha.busca = e.target.value;
  renderizarPlanilha();
});

document.getElementById("categoria-planilha").addEventListener("change", (e) => {
  planilha.categoria = e.target.value;
  renderizarPlanilha();
});

const tabelaPlanilha = document.getElementById("tabela-planilha");
tabelaPlanilha.addEventListener("click", (e) => {
  const th = e.target.closest("[data-ordenar]");
  if (th) {
    const campo = th.dataset.ordenar;
    if (planilha.campo === campo) planilha.direcao *= -1;
    else { planilha.campo = campo; planilha.direcao = 1; }
    renderizarPlanilha();
    return;
  }
  const tr = e.target.closest("[data-editar-linha]");
  if (tr) abrirFormulario(produtos.find((p) => p.id === Number(tr.dataset.editarLinha)));
});
tabelaPlanilha.addEventListener("keydown", (e) => {
  if (e.key !== "Enter" && e.key !== " ") return;
  const alvo = e.target.closest("[data-ordenar], [data-editar-linha]");
  if (!alvo) return;
  e.preventDefault();
  alvo.click();
});

document.getElementById("baixar-csv").addEventListener("click", () => {
  const linhas = linhasFiltradas().map((l) => [
    l.nome, l.opcao, l.categoria, l.p.visivel ? "Sim" : "Não", l.estoque ?? "",
    numCSV(l.custo), numCSV(l.preco), numCSV(l.lucro),
    l.margem === null ? "" : l.margem.toFixed(1).replace(".", ","),
    numCSV(l.valorCusto), numCSV(l.valorVenda),
  ]);
  baixarCSV(`zelie-estoque-${dataLocal()}.csv`,
    ["Produto", "Opção", "Categoria", "Na loja", "Estoque", "Custo", "Venda", "Lucro/un.", "Margem %", "Estoque a custo", "Estoque a venda"],
    linhas);
});

// ---------- Vendas ----------

function intervaloVendas() {
  const tipo = document.getElementById("periodo-vendas").value;
  const hoje = new Date();
  const menosDias = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return d; };
  switch (tipo) {
    case "hoje": return [dataLocal(hoje), dataLocal(hoje)];
    case "7": return [dataLocal(menosDias(6)), dataLocal(hoje)];
    case "30": return [dataLocal(menosDias(29)), dataLocal(hoje)];
    case "mes-passado": {
      const ini = new Date(hoje.getFullYear(), hoje.getMonth() - 1, 1);
      const fim = new Date(hoje.getFullYear(), hoje.getMonth(), 0);
      return [dataLocal(ini), dataLocal(fim)];
    }
    case "tudo": return ["2000-01-01", "2999-12-31"];
    case "personalizado":
      return [document.getElementById("vendas-de").value || "2000-01-01",
              document.getElementById("vendas-ate").value || "2999-12-31"];
    default: return [dataLocal(new Date(hoje.getFullYear(), hoje.getMonth(), 1)), dataLocal(hoje)];
  }
}

async function carregarVendas() {
  const [de, ate] = intervaloVendas();
  const { data, error } = await db.from("vendas")
    .select("id, data, canal, forma_pagamento, cliente, observacao, cancelada, venda_itens(id, descricao, quantidade, preco_unitario, custo_unitario)")
    .gte("data", de).lte("data", ate)
    .order("data", { ascending: false }).order("id", { ascending: false });
  if (error) {
    console.error(error);
    toast("Erro ao carregar as vendas. Rode o supabase_setup.sql atualizado.", "erro");
    return;
  }
  vendas = data;
  renderizarVendas();
}

function totaisVenda(v) {
  let total = 0, custo = 0, lucro = 0, semCusto = false;
  v.venda_itens.forEach((i) => {
    const bruto = i.quantidade * Number(i.preco_unitario);
    total += bruto;
    if (i.custo_unitario === null) { semCusto = true; return; }
    custo += i.quantidade * Number(i.custo_unitario);
    lucro += bruto - i.quantidade * Number(i.custo_unitario);
  });
  return { total, custo, lucro, semCusto };
}

function renderizarVendas() {
  const validas = vendas.filter((v) => !v.cancelada);
  let faturamento = 0, lucro = 0, faturamentoComCusto = 0, itens = 0;
  validas.forEach((v) => {
    const t = totaisVenda(v);
    faturamento += t.total;
    lucro += t.lucro;
    v.venda_itens.forEach((i) => {
      itens += i.quantidade;
      if (i.custo_unitario !== null) faturamentoComCusto += i.quantidade * Number(i.preco_unitario);
    });
  });
  const margem = faturamentoComCusto > 0 ? (lucro / faturamentoComCusto) * 100 : null;
  const ticket = validas.length ? faturamento / validas.length : 0;

  document.getElementById("resumo-vendas").innerHTML = `
    <div class="resumo-item"><span>Vendas</span><strong>${validas.length}</strong></div>
    <div class="resumo-item"><span>Itens vendidos</span><strong>${itens}</strong></div>
    <div class="resumo-item"><span>Faturamento</span><strong>${formatarPreco(faturamento)}</strong></div>
    <div class="resumo-item"><span>Lucro</span><strong>${formatarPreco(lucro)}</strong></div>
    <div class="resumo-item"><span>Margem</span><strong>${margem !== null ? formatarPct(margem) : "—"}</strong></div>
    <div class="resumo-item"><span>Ticket médio</span><strong>${formatarPreco(ticket)}</strong></div>`;

  const tabela = document.getElementById("tabela-vendas");
  const cab = `<thead><tr><th>Data</th><th>Itens</th><th>Cliente</th><th>Canal · Pagamento</th>
    <th class="num">Total</th><th class="num">Lucro</th><th></th></tr></thead>`;
  if (!vendas.length) {
    tabela.innerHTML = `${cab}<tbody><tr><td colspan="7" class="vazio">Nenhuma venda neste período.
      Use <strong>+ Registrar venda</strong> quando vender algo.</td></tr></tbody>`;
    return;
  }
  tabela.innerHTML = cab + "<tbody>" + vendas.map((v) => {
    const t = totaisVenda(v);
    const itensHtml = v.venda_itens.map((i) =>
      `<div>${i.quantidade}× ${esc(i.descricao)} <span class="item-meta">(${formatarPreco(i.preco_unitario)})</span></div>`).join("");
    return `
      <tr class="${v.cancelada ? "venda-cancelada" : ""}">
        <td>${formatarData(v.data)}</td>
        <td class="col-itens">${itensHtml}${v.observacao ? `<div class="item-meta">${esc(v.observacao)}</div>` : ""}</td>
        <td>${esc(v.cliente || "") || '<span class="sem-valor">—</span>'}</td>
        <td>${esc([v.canal, v.forma_pagamento].filter(Boolean).join(" · "))}</td>
        <td class="num"><strong>${formatarPreco(t.total)}</strong></td>
        <td class="num">${formatarPreco(t.lucro)}${t.semCusto ? ' <span class="item-meta" title="Algum item sem custo cadastrado">*</span>' : ""}</td>
        <td class="num">${v.cancelada
          ? '<span class="selo-admin alerta">Cancelada</span>'
          : `<button type="button" class="botao botao-perigo botao-pequeno" data-cancelar-venda="${v.id}">Cancelar</button>`}</td>
      </tr>`;
  }).join("") + "</tbody>";
}

document.getElementById("periodo-vendas").addEventListener("change", (e) => {
  document.getElementById("datas-personalizadas").hidden = e.target.value !== "personalizado";
  carregarVendas();
});
document.getElementById("vendas-de").addEventListener("change", carregarVendas);
document.getElementById("vendas-ate").addEventListener("change", carregarVendas);

document.getElementById("tabela-vendas").addEventListener("click", async (e) => {
  const botao = e.target.closest("[data-cancelar-venda]");
  if (!botao) return;
  if (!confirmarComSegundoClique(botao, "Confirmar?")) return;
  botao.disabled = true;
  const { error } = await db.rpc("cancelar_venda", { p_venda_id: Number(botao.dataset.cancelarVenda) });
  if (error) { toast(error.message, "erro"); botao.disabled = false; return; }
  toast("Venda cancelada e itens devolvidos ao estoque.");
  await carregar();
  await carregarVendas();
});

document.getElementById("baixar-vendas").addEventListener("click", () => {
  const linhas = [];
  vendas.forEach((v) => v.venda_itens.forEach((i) => {
    const total = i.quantidade * Number(i.preco_unitario);
    const custo = i.custo_unitario === null ? null : i.quantidade * Number(i.custo_unitario);
    linhas.push([
      formatarData(v.data), v.id, i.descricao, i.quantidade, numCSV(i.preco_unitario), numCSV(total),
      numCSV(i.custo_unitario), numCSV(custo), numCSV(custo === null ? null : total - custo),
      v.canal || "", v.forma_pagamento || "", v.cliente || "", v.observacao || "", v.cancelada ? "Cancelada" : "OK",
    ]);
  }));
  const [de, ate] = intervaloVendas();
  baixarCSV(`zelie-vendas-${de}-a-${ate}.csv`.replace("2000-01-01-a-2999-12-31", "tudo"),
    ["Data", "Venda nº", "Produto", "Qtd", "Preço unit.", "Total", "Custo unit.", "Custo total", "Lucro",
     "Canal", "Pagamento", "Cliente", "Observação", "Situação"],
    linhas);
});

// ---------- Registrar venda ----------

const janelaVenda = document.getElementById("janela-venda");
const itensVenda = document.getElementById("itens-venda");

document.getElementById("botao-registrar-venda").addEventListener("click", () => {
  document.getElementById("form-venda").reset();
  document.getElementById("v-data").value = dataLocal();
  document.getElementById("venda-erro").textContent = "";
  itensVenda.innerHTML = "";
  adicionarItemVenda();
  janelaVenda.showModal();
});

function opcoesProdutoHtml() {
  return '<option value="">Escolha o produto…</option>' + categorias.map((c) => {
    const ps = produtos.filter((p) => p.categoria_id === c.id);
    if (!ps.length) return "";
    return `<optgroup label="${esc(c.nome)}">${ps.map((p) => {
      const total = estoqueTotal(p);
      const aviso = total === 0 ? " (esgotado)" : p.visivel ? "" : " (escondido)";
      return `<option value="${p.id}" ${total === 0 ? "disabled" : ""}>${esc(p.nome)}${aviso}</option>`;
    }).join("")}</optgroup>`;
  }).join("");
}

function adicionarItemVenda() {
  const linha = document.createElement("div");
  linha.className = "item-venda";
  linha.innerHTML = `
    <label class="iv-produto"><span>Produto</span><select data-campo="produto">${opcoesProdutoHtml()}</select></label>
    <label class="iv-opcao" hidden><span>Opção</span><select data-campo="opcao"></select></label>
    <label class="iv-qtd"><span>Qtd</span><input type="number" min="1" step="1" value="1" data-campo="qtd"></label>
    <label class="iv-preco"><span>Preço un. (R$)</span><input type="number" min="0" step="0.01" data-campo="preco"></label>
    <div class="iv-subtotal"><span>Subtotal</span><strong data-subtotal>R$ 0,00</strong></div>
    <button type="button" class="remover-linha" aria-label="Remover item" title="Remover">×</button>`;
  itensVenda.appendChild(linha);
  atualizarTotalVenda();
}

document.getElementById("add-item-venda").addEventListener("click", adicionarItemVenda);

function produtoDaLinha(linha) {
  return produtos.find((p) => p.id === Number(linha.querySelector('[data-campo="produto"]').value));
}

function variacaoDaLinha(linha, p) {
  const id = Number(linha.querySelector('[data-campo="opcao"]').value);
  return p && id ? p.variacoes.find((v) => v.id === id) : null;
}

itensVenda.addEventListener("change", (e) => {
  const linha = e.target.closest(".item-venda");
  if (!linha) return;
  const p = produtoDaLinha(linha);
  const campoOpcao = linha.querySelector(".iv-opcao");
  const selOpcao = linha.querySelector('[data-campo="opcao"]');
  const inputPreco = linha.querySelector('[data-campo="preco"]');
  const inputQtd = linha.querySelector('[data-campo="qtd"]');

  if (e.target.dataset.campo === "produto") {
    const vs = p ? ordenarVariacoes(p.variacoes) : [];
    campoOpcao.hidden = vs.length === 0;
    selOpcao.innerHTML = vs.length
      ? (vs.length > 1 ? '<option value="">Escolha…</option>' : "") + vs.map((v) =>
          `<option value="${v.id}" ${v.estoque > 0 ? "" : "disabled"}>${esc(rotuloVariacao(v) || "Unidade")} — ${v.estoque} em estoque</option>`).join("")
      : "";
    const v = variacaoDaLinha(linha, p);
    inputPreco.value = p ? precoDe(p, v).toFixed(2) : "";
    inputQtd.max = v ? v.estoque : "";
  }
  if (e.target.dataset.campo === "opcao") {
    const v = variacaoDaLinha(linha, p);
    if (p) inputPreco.value = precoDe(p, v).toFixed(2);
    inputQtd.max = v ? v.estoque : "";
  }
  atualizarTotalVenda();
});

itensVenda.addEventListener("input", atualizarTotalVenda);

itensVenda.addEventListener("click", (e) => {
  if (!e.target.closest(".remover-linha")) return;
  e.target.closest(".item-venda").remove();
  if (!itensVenda.children.length) adicionarItemVenda();
  atualizarTotalVenda();
});

function atualizarTotalVenda() {
  let total = 0;
  itensVenda.querySelectorAll(".item-venda").forEach((linha) => {
    const qtd = Number(linha.querySelector('[data-campo="qtd"]').value) || 0;
    const preco = lerNumero(linha.querySelector('[data-campo="preco"]')) || 0;
    linha.querySelector("[data-subtotal]").textContent = formatarPreco(qtd * preco);
    total += qtd * preco;
  });
  document.getElementById("venda-total").textContent = formatarPreco(total);
}

janelaVenda.addEventListener("click", (e) => {
  if (e.target === janelaVenda || e.target.closest("[data-fechar]")) janelaVenda.close();
});

document.getElementById("form-venda").addEventListener("submit", async (e) => {
  e.preventDefault();
  const erro = document.getElementById("venda-erro");
  erro.textContent = "";

  const itens = [];
  for (const linha of itensVenda.querySelectorAll(".item-venda")) {
    const p = produtoDaLinha(linha);
    if (!p) continue;
    const temOpcoes = (p.variacoes || []).length > 0;
    const v = variacaoDaLinha(linha, p);
    const qtd = parseInt(linha.querySelector('[data-campo="qtd"]').value, 10);
    const preco = lerNumero(linha.querySelector('[data-campo="preco"]'));
    if (temOpcoes && !v) { erro.textContent = `Escolha a opção de "${p.nome}".`; return; }
    if (!(qtd > 0)) { erro.textContent = `Quantidade inválida em "${p.nome}".`; return; }
    if (v && qtd > v.estoque) { erro.textContent = `"${p.nome}" (${rotuloVariacao(v)}) só tem ${v.estoque} em estoque.`; return; }
    if (preco === null || preco < 0) { erro.textContent = `Preço inválido em "${p.nome}".`; return; }
    itens.push({ produto_id: p.id, variacao_id: v ? v.id : null, quantidade: qtd, preco_unitario: preco });
  }
  if (!itens.length) { erro.textContent = "Adicione pelo menos um produto."; return; }

  const botao = document.getElementById("botao-confirmar-venda");
  botao.disabled = true;
  botao.textContent = "Registrando…";
  const { error } = await db.rpc("registrar_venda", {
    p_itens: itens,
    p_data: document.getElementById("v-data").value || dataLocal(),
    p_canal: document.getElementById("v-canal").value,
    p_forma_pagamento: document.getElementById("v-pagamento").value,
    p_cliente: document.getElementById("v-cliente").value.trim() || null,
    p_observacao: document.getElementById("v-obs").value.trim() || null,
  });
  botao.disabled = false;
  botao.textContent = "Registrar e baixar estoque";
  if (error) {
    console.error(error);
    erro.textContent = error.message;
    return;
  }
  janelaVenda.close();
  toast("Venda registrada e estoque atualizado 💕");
  await carregar();
  if (!document.getElementById("aba-vendas").hidden) await carregarVendas();
});

// ---------- Formulário de produto ----------

const janelaForm = document.getElementById("janela-form");
const listaVariacoes = document.getElementById("lista-variacoes");
const gradeFotos = document.getElementById("fotos-produto");
const campoPreco = document.getElementById("p-preco");
const campoCusto = document.getElementById("p-custo");
const campoRotulo = document.getElementById("p-rotulo-cor");

document.getElementById("botao-novo").addEventListener("click", () => abrirFormulario(null));

function abrirFormulario(produto) {
  if (categorias.length === 0) {
    toast("Cadastre uma categoria antes (aba Categorias).", "erro");
    return;
  }
  editando = produto;
  fotosForm = fotosDoProduto(produto || {}).map((url) => ({ url }));

  document.getElementById("titulo-form").textContent = produto ? "Editar produto" : "Novo produto";
  document.getElementById("p-visivel").checked = produto ? produto.visivel : true;
  document.getElementById("p-nome").value = produto?.nome || "";
  campoPreco.value = produto && Number(produto.preco) > 0 ? Number(produto.preco).toFixed(2) : "";
  campoCusto.value = produto && custosProduto.has(produto.id) ? custosProduto.get(produto.id).toFixed(2) : "";
  document.getElementById("p-descricao").value = produto?.descricao || "";
  document.getElementById("p-fotos").value = "";
  document.getElementById("form-erro").textContent = "";

  const select = document.getElementById("p-categoria");
  select.innerHTML = '<option value="">Escolha…</option>' +
    categorias.map((c) => `<option value="${c.id}">${esc(c.nome)}</option>`).join("");
  select.value = produto?.categoria_id ?? "";

  const rotulo = produto?.rotulo_cor || "";
  if (rotulo && ![...campoRotulo.options].some((o) => o.value === rotulo)) {
    campoRotulo.insertAdjacentHTML("beforeend", `<option value="${esc(rotulo)}">${esc(rotulo)}</option>`);
  }
  campoRotulo.value = rotulo;

  renderizarFotosForm();
  atualizarLucroForm();

  listaVariacoes.innerHTML = "";
  ordenarVariacoes(produto?.variacoes).forEach((v) => adicionarLinha(v));
  atualizarPlaceholdersVariacoes();

  janelaForm.showModal();
  document.getElementById("p-nome").focus();
}

function atualizarLucroForm() {
  const el = document.getElementById("p-lucro");
  const conta = calcularLucro(lerNumero(campoPreco), lerNumero(campoCusto));
  el.hidden = !conta;
  if (!conta) return;
  el.className = `lucro-info ${classeMargem(conta.margem)}`;
  el.textContent = conta.lucro >= 0
    ? `Lucro de ${formatarPreco(conta.lucro)} por peça (margem de ${formatarPct(conta.margem)})`
    : `Prejuízo de ${formatarPreco(-conta.lucro)} por peça: o preço de venda está abaixo do custo.`;
}

// as opções mostram o preço/custo do produto como "padrão" quando vazias
function atualizarPlaceholdersVariacoes() {
  const preco = lerNumero(campoPreco), custo = lerNumero(campoCusto);
  const nomeCor = campoRotulo.value || "Cor";
  listaVariacoes.querySelectorAll(".linha-variacao").forEach((l) => {
    l.querySelector('[data-campo="preco"]').placeholder = preco ? preco.toFixed(2).replace(".", ",") : "do produto";
    l.querySelector('[data-campo="custo"]').placeholder = custo !== null ? custo.toFixed(2).replace(".", ",") : "do produto";
    l.querySelector(".rotulo-cor-linha").textContent = nomeCor;
  });
}

campoPreco.addEventListener("input", () => { atualizarLucroForm(); atualizarPlaceholdersVariacoes(); });
campoCusto.addEventListener("input", () => { atualizarLucroForm(); atualizarPlaceholdersVariacoes(); });
campoRotulo.addEventListener("change", atualizarPlaceholdersVariacoes);

function arquivoValido(arquivo) {
  if (arquivo.size > 30 * 1024 * 1024) {
    toast("Foto muito grande (máx. 30 MB).", "erro");
    return false;
  }
  return true;
}

function renderizarFotosForm() {
  if (!fotosForm.length) {
    gradeFotos.innerHTML = '<p class="campo-ajuda">Nenhuma foto ainda.</p>';
    return;
  }
  gradeFotos.innerHTML = fotosForm.map((f, i) => `
    <div class="foto-item ${i === 0 ? "principal" : ""}">
      <img src="${esc(f.url || f.previa)}" alt="Foto ${i + 1}">
      ${i === 0 ? '<span class="foto-selo">Principal</span>'
                : `<button type="button" class="foto-acao" data-principal="${i}" title="Usar como principal">★</button>`}
      <button type="button" class="foto-acao foto-remover" data-remover-foto="${i}" title="Remover foto">×</button>
    </div>`).join("");
}

document.getElementById("p-fotos").addEventListener("change", (e) => {
  for (const arquivo of e.target.files) {
    if (arquivoValido(arquivo)) fotosForm.push({ arquivo, previa: URL.createObjectURL(arquivo) });
  }
  e.target.value = "";
  renderizarFotosForm();
});

gradeFotos.addEventListener("click", (e) => {
  const principal = e.target.closest("[data-principal]");
  if (principal) {
    const [foto] = fotosForm.splice(Number(principal.dataset.principal), 1);
    fotosForm.unshift(foto);
  }
  const remover = e.target.closest("[data-remover-foto]");
  if (remover) fotosForm.splice(Number(remover.dataset.removerFoto), 1);
  renderizarFotosForm();
});

function adicionarLinha(v = {}) {
  const linha = document.createElement("div");
  linha.className = "linha-variacao";
  if (v.id) linha.dataset.id = v.id;
  linha.dataset.fotoAtual = v.foto_url || "";
  const custo = v.id && custosVariacao.has(v.id) ? custosVariacao.get(v.id).toFixed(2) : "";
  linha.innerHTML = `
    <label><span>Tamanho</span><input placeholder="P, 40ml…" data-campo="tamanho" value="${esc(v.tamanho || "")}"></label>
    <label><span class="rotulo-cor-linha">Cor</span><input placeholder="Nude 02…" data-campo="cor" value="${esc(v.cor || "")}"></label>
    <label><span>Estoque</span><input type="number" min="0" step="1" data-campo="estoque" value="${v.estoque ?? 0}"></label>
    <label><span>Preço</span><input type="number" min="0" step="0.01" data-campo="preco" value="${v.preco !== null && v.preco !== undefined ? Number(v.preco).toFixed(2) : ""}"></label>
    <label><span>Custo</span><input type="number" min="0" step="0.01" data-campo="custo" value="${custo}"></label>
    <div class="lv-foto">
      <span>Foto</span>
      <button type="button" class="foto-opcao" title="Foto desta opção">${v.foto_url ? `<img src="${esc(v.foto_url)}" alt="">` : "+"}</button>
      <input type="file" accept="image/*" hidden>
    </div>
    <button type="button" class="remover-linha" aria-label="Remover opção" title="Remover">×</button>`;
  listaVariacoes.appendChild(linha);
  atualizarPlaceholdersVariacoes();
}

document.getElementById("add-variacao").addEventListener("click", () => adicionarLinha());
document.getElementById("add-ppmg").addEventListener("click", () => {
  listaVariacoes.querySelectorAll(".linha-variacao:not([data-id])").forEach((l) => {
    const vazio = [...l.querySelectorAll('[data-campo="tamanho"], [data-campo="cor"]')].every((i) => !i.value.trim());
    if (vazio) l.remove();
  });
  ["P", "M", "G"].forEach((t) => adicionarLinha({ tamanho: t, estoque: 0 }));
});

listaVariacoes.addEventListener("click", (e) => {
  if (e.target.closest(".remover-linha")) { e.target.closest(".linha-variacao").remove(); return; }
  const botaoFoto = e.target.closest(".foto-opcao");
  if (botaoFoto) botaoFoto.parentElement.querySelector('input[type="file"]').click();
});

listaVariacoes.addEventListener("change", (e) => {
  if (e.target.type !== "file") return;
  const arquivo = e.target.files[0];
  const linha = e.target.closest(".linha-variacao");
  if (!arquivo || !arquivoValido(arquivo)) { e.target.value = ""; return; }
  linha._fotoNova = arquivo;
  linha.querySelector(".foto-opcao").innerHTML = `<img src="${URL.createObjectURL(arquivo)}" alt="">`;
});

janelaForm.addEventListener("click", (e) => {
  if (e.target === janelaForm || e.target.closest("[data-fechar]")) janelaForm.close();
});

// "p" -> "P", "gg" -> "GG", "p/m" -> "P/M"; "40ml" fica como está
function normalizarTamanho(texto) {
  const t = texto.trim();
  if (!t) return null;
  return /^[a-z]{1,3}(\/[a-z]{1,3})?$/i.test(t) ? t.toUpperCase() : t;
}

function lerVariacoesDoForm() {
  return [...listaVariacoes.querySelectorAll(".linha-variacao")].map((l) => ({
    elemento: l,
    id: l.dataset.id ? Number(l.dataset.id) : null,
    tamanho: normalizarTamanho(l.querySelector('[data-campo="tamanho"]').value),
    cor: l.querySelector('[data-campo="cor"]').value.trim() || null,
    estoque: Math.max(0, parseInt(l.querySelector('[data-campo="estoque"]').value, 10) || 0),
    preco: lerNumero(l.querySelector('[data-campo="preco"]')),
    custo: lerNumero(l.querySelector('[data-campo="custo"]')),
    fotoAtual: l.dataset.fotoAtual || null,
    fotoNova: l._fotoNova || null,
  }));
}

document.getElementById("form-produto").addEventListener("submit", async (e) => {
  e.preventDefault();
  const erro = document.getElementById("form-erro");
  erro.textContent = "";

  const visivel = document.getElementById("p-visivel").checked;
  const nome = document.getElementById("p-nome").value.trim();
  const preco = lerNumero(campoPreco);
  const custo = lerNumero(campoCusto);
  const categoria_id = Number(document.getElementById("p-categoria").value) || null;
  const descricao = document.getElementById("p-descricao").value.trim() || null;
  const rotulo_cor = campoRotulo.value || null;
  const variacoes = lerVariacoesDoForm();

  if (!nome) { erro.textContent = "Preencha o nome."; return; }
  if (preco !== null && !(preco >= 0)) { erro.textContent = "Preço de venda inválido."; return; }
  if (visivel && !(preco > 0)) {
    erro.textContent = "Para mostrar na loja, preencha o preço de venda (ou desmarque \"Mostrar na loja\").";
    return;
  }
  if (custo !== null && !(custo >= 0)) { erro.textContent = "Preço de custo inválido."; return; }
  if (!categoria_id) { erro.textContent = "Escolha a categoria."; return; }
  if (variacoes.some((v) => (v.preco !== null && !(v.preco >= 0)) || (v.custo !== null && !(v.custo >= 0)))) {
    erro.textContent = "Há preço ou custo inválido nas opções.";
    return;
  }
  if (variacoes.length > 1 && variacoes.some((v) => !v.tamanho && !v.cor)) {
    erro.textContent = "Cada opção precisa de tamanho ou cor (ou deixe só uma linha, para produto sem opções).";
    return;
  }
  const chaves = variacoes.map((v) => `${v.tamanho}|${v.cor}`);
  if (new Set(chaves).size !== chaves.length) {
    erro.textContent = "Há opções repetidas (mesmo tamanho e cor).";
    return;
  }

  const botao = document.getElementById("botao-salvar");
  botao.disabled = true;
  botao.textContent = "Salvando…";
  try {
    await salvarProduto({ nome, preco: preco ?? 0, categoria_id, descricao, visivel, rotulo_cor }, custo, variacoes);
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

async function salvarProduto(dados, custo, variacoes) {
  // 1) fotos do produto (envia as novas, na ordem escolhida; a 1ª é a principal)
  const fotos = [];
  for (const f of fotosForm) fotos.push(f.url || await enviarFoto(f.arquivo));
  const foto_url = fotos[0] || null;

  // 2) produto
  let id = editando?.id;
  if (id) {
    const { error } = await db.from("produtos").update({ ...dados, foto_url, fotos }).eq("id", id);
    if (error) throw error;
  } else {
    const { data, error } = await db.from("produtos").insert({ ...dados, foto_url, fotos }).select("id").single();
    if (error) throw error;
    id = data.id;
  }

  // 3) custo padrão do produto (tabela só de admin)
  if (custo === null) {
    const { error } = await db.from("custos").delete().eq("produto_id", id);
    if (error) throw error;
  } else {
    const { error } = await db.from("custos").upsert({ produto_id: id, preco_custo: custo });
    if (error) throw error;
  }

  // 4) opções removidas
  const idsMantidos = new Set(variacoes.filter((v) => v.id).map((v) => v.id));
  const removidas = (editando?.variacoes || []).filter((v) => !idsMantidos.has(v.id));
  if (removidas.length) {
    const { error } = await db.from("variacoes").delete().in("id", removidas.map((v) => v.id));
    if (error) throw error;
    for (const v of removidas) await apagarFoto(v.foto_url);
  }

  // 5) opções novas/alteradas (+ foto e custo de cada uma)
  for (const v of variacoes) {
    let fotoOpcao = v.fotoAtual;
    if (v.fotoNova) fotoOpcao = await enviarFoto(v.fotoNova);
    const linha = { tamanho: v.tamanho, cor: v.cor, estoque: v.estoque, preco: v.preco, foto_url: fotoOpcao };

    let vid = v.id;
    if (vid) {
      const { error } = await db.from("variacoes").update(linha).eq("id", vid);
      if (error) throw error;
    } else {
      const { data, error } = await db.from("variacoes").insert({ ...linha, produto_id: id }).select("id").single();
      if (error) throw error;
      vid = data.id;
    }
    if (v.fotoNova && v.fotoAtual) await apagarFoto(v.fotoAtual);

    if (v.custo !== null) {
      const { error } = await db.from("custos_variacoes").upsert({ variacao_id: vid, preco_custo: v.custo });
      if (error) throw error;
    } else if (custosVariacao.has(vid)) {
      const { error } = await db.from("custos_variacoes").delete().eq("variacao_id", vid);
      if (error) throw error;
    }
  }

  // 6) apaga do Storage as fotos que foram removidas
  for (const url of fotosDoProduto(editando || {})) {
    if (!fotos.includes(url)) await apagarFoto(url);
  }
}

// ---------- Fotos (Supabase Storage) ----------

// Reduz a foto no navegador antes de enviar: 3–5 MB viram uns 150–300 KB.
async function reduzirFoto(arquivo, ladoMaximo = 1400, qualidade = 0.82) {
  if (!arquivo.type.startsWith("image/") || arquivo.type === "image/gif") return arquivo;
  const url = URL.createObjectURL(arquivo);
  try {
    const img = await new Promise((ok, falha) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = falha;
      i.src = url;
    });
    const escala = Math.min(1, ladoMaximo / Math.max(img.naturalWidth, img.naturalHeight));
    const largura = Math.round(img.naturalWidth * escala);
    const altura = Math.round(img.naturalHeight * escala);
    const canvas = document.createElement("canvas");
    canvas.width = largura;
    canvas.height = altura;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, largura, altura);
    ctx.drawImage(img, 0, 0, largura, altura);
    const blob = await new Promise((ok) => canvas.toBlob(ok, "image/jpeg", qualidade));
    if (!blob || blob.size >= arquivo.size) return arquivo;
    return new File([blob], "foto.jpg", { type: "image/jpeg" });
  } catch {
    return arquivo; // formato que o navegador não abre: envia o original
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function enviarFoto(original) {
  const arquivo = await reduzirFoto(original);
  if (arquivo.size > 5 * 1024 * 1024) {
    throw new Error("a foto ficou maior que 5 MB mesmo depois de reduzida; tente outra foto");
  }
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
    toast(error.code === "23503" ? "Ainda há produtos nessa categoria." : `Erro: ${error.message}`, "erro");
    return;
  }
  toast("Categoria excluída.");
  await carregar();
});

iniciar();
