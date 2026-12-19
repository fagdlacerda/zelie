// Escrita de produtos: salvar (com fotos, opções e custos), esconder/mostrar e excluir.

import { db, verificar } from "./cliente.js";
import { enviarFoto, apagarFoto } from "./fotos.js";
import { fotosDoProduto } from "../comum/produto.js";

export async function alterarVisibilidade(id, visivel) {
  verificar(await db.from("produtos").update({ visivel }).eq("id", id));
}

// Exclui o produto (as opções e custos vão junto, pelo banco) e as fotos dele.
export async function excluirProduto(produto) {
  verificar(await db.from("produtos").delete().eq("id", produto.id));
  for (const url of fotosDoProduto(produto)) await apagarFoto(url);
  for (const v of produto.variacoes || []) await apagarFoto(v.foto_url);
}

// Só os campos que mudaram. Assim, salvar não regrava por cima do que mudou no
// banco com o formulário aberto (ex.: o estoque baixado por uma venda do site).
function mudancas(antes, depois) {
  const iguais = (a, b) => a === b || JSON.stringify(a ?? null) === JSON.stringify(b ?? null) ||
    (typeof b === "number" && a !== null && a !== undefined && Number(a) === b);
  return Object.fromEntries(Object.entries(depois).filter(([campo, valor]) => !iguais(antes[campo], valor)));
}

/**
 * Cria ou atualiza um produto completo.
 * @param original        produto como estava antes (null = produto novo)
 * @param dados           { nome, preco, categoria_id, descricao, visivel, rotulo_cor, peso_g, marca }
 * @param custo           custo padrão do produto (null = sem custo)
 * @param fotos           [{ url } já enviada | { arquivo } nova], na ordem (a 1ª é a principal)
 * @param variacoes       [{ id, tamanho, cor, estoque, preco, custo, fotoAtual, fotoNova }]
 * @param custosVariacao  Map variacao_id -> custo atual (para saber o que apagar)
 */
export async function salvarProduto({ original, dados, custo, fotos, variacoes, custosVariacao }) {
  // 1) fotos do produto (envia as novas, na ordem escolhida)
  const urls = [];
  for (const f of fotos) urls.push(f.url || await enviarFoto(f.arquivo));
  const foto_url = urls[0] || null;

  // 2) produto
  let id = original?.id;
  if (id) {
    const novos = mudancas(original, dados);
    if (JSON.stringify(urls) !== JSON.stringify(fotosDoProduto(original))) Object.assign(novos, { foto_url, fotos: urls });
    if (Object.keys(novos).length) verificar(await db.from("produtos").update(novos).eq("id", id));
  } else {
    id = verificar(await db.from("produtos").insert({ ...dados, foto_url, fotos: urls }).select("id").single()).id;
  }

  // 3) custo padrão do produto (tabela só de admin)
  if (custo === null) {
    verificar(await db.from("custos").delete().eq("produto_id", id));
  } else {
    verificar(await db.from("custos").upsert({ produto_id: id, preco_custo: custo }));
  }

  // 4) opções removidas
  const idsMantidos = new Set(variacoes.filter((v) => v.id).map((v) => v.id));
  const removidas = (original?.variacoes || []).filter((v) => !idsMantidos.has(v.id));
  if (removidas.length) {
    verificar(await db.from("variacoes").delete().in("id", removidas.map((v) => v.id)));
    for (const v of removidas) await apagarFoto(v.foto_url);
  }

  // 5) opções novas/alteradas (+ foto e custo de cada uma)
  for (const v of variacoes) {
    let fotoOpcao = v.fotoAtual;
    if (v.fotoNova) fotoOpcao = await enviarFoto(v.fotoNova);
    const linha = { tamanho: v.tamanho, cor: v.cor, estoque: v.estoque, preco: v.preco, foto_url: fotoOpcao };

    let vid = v.id;
    if (vid) {
      const novos = mudancas(original.variacoes.find((x) => x.id === vid), linha);
      if (Object.keys(novos).length) verificar(await db.from("variacoes").update(novos).eq("id", vid));
    } else {
      vid = verificar(await db.from("variacoes").insert({ ...linha, produto_id: id }).select("id").single()).id;
    }
    if (v.fotoNova && v.fotoAtual) await apagarFoto(v.fotoAtual);

    if (v.custo !== null) {
      verificar(await db.from("custos_variacoes").upsert({ variacao_id: vid, preco_custo: v.custo }));
    } else if (custosVariacao.has(vid)) {
      verificar(await db.from("custos_variacoes").delete().eq("variacao_id", vid));
    }
  }

  // 6) apaga do Storage as fotos que foram removidas
  for (const url of fotosDoProduto(original || {})) {
    if (!urls.includes(url)) await apagarFoto(url);
  }
}
