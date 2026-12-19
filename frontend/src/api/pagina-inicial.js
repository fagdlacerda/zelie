// Página inicial (home): os 3 blocos que as donas montam no painel
// (tabelas pagina_inicial_*; ver supabase/08_pagina_inicial.sql).

import { db, verificar } from "./cliente.js";

// Devolve os blocos em ordem, cada um com:
//   { id, sobre, titulo, frase, botao_texto, botao_categoria_id, foto_url, foto_posicao ("50% 30%", computador), foto_posicao_celular, com_abas,
//     abas: [{ id, nome, categoria_id, foto_url (vazio = usa a do bloco), foto_posicao, foto_posicao_celular, produtos: [produto_id, ...] }],
//     produtos: [produto_id, ...] }        (produtos fora de abas)
export async function carregarPaginaInicial() {
  const [blocos, abas, itens] = await Promise.all([
    db.from("pagina_inicial_blocos")
      .select("id, sobre, titulo, frase, botao_texto, botao_categoria_id, foto_url, foto_posicao, foto_posicao_celular, com_abas").order("id"),
    db.from("pagina_inicial_abas").select("id, bloco_id, nome, categoria_id, posicao, foto_url, foto_posicao, foto_posicao_celular").order("posicao"),
    db.from("pagina_inicial_produtos").select("bloco_id, aba_id, produto_id, posicao").order("posicao"),
  ]).then((r) => r.map(verificar));

  return blocos.map((b) => ({
    ...b,
    abas: abas.filter((a) => a.bloco_id === b.id).map((a) => ({
      id: a.id, nome: a.nome, categoria_id: a.categoria_id,
      foto_url: a.foto_url, foto_posicao: a.foto_posicao, foto_posicao_celular: a.foto_posicao_celular,
      produtos: itens.filter((i) => i.aba_id === a.id).map((i) => i.produto_id),
    })),
    produtos: itens.filter((i) => i.bloco_id === b.id && i.aba_id == null).map((i) => i.produto_id),
  }));
}

// Salva um bloco inteiro de uma vez (textos, abas e produtos): tudo ou nada.
export async function salvarBlocoInicial(bloco) {
  verificar(await db.rpc("salvar_bloco_inicial", {
    p_bloco: bloco.id,
    p_textos: {
      sobre: bloco.sobre, titulo: bloco.titulo, frase: bloco.frase,
      botao_texto: bloco.botao_texto, botao_categoria_id: bloco.botao_categoria_id ?? "",
      foto_url: bloco.foto_url ?? "",
      foto_posicao: bloco.foto_posicao || "50% 50%",
      foto_posicao_celular: bloco.foto_posicao_celular || "50% 50%",
    },
    p_abas: bloco.com_abas ? bloco.abas.map((a) => ({
      nome: a.nome, categoria_id: a.categoria_id ?? "", produtos: a.produtos,
      foto_url: a.foto_url ?? "",
      foto_posicao: a.foto_posicao || "50% 50%",
      foto_posicao_celular: a.foto_posicao_celular || "50% 50%",
    })) : [],
    p_produtos: bloco.com_abas ? [] : bloco.produtos,
  }));
}
