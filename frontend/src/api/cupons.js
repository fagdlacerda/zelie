// Cupons de desconto. A loja só pergunta se um código vale (conferir_cupom_itens);
// a lista é do painel: todos que entram leem, só admin altera.

import { db, verificar } from "./cliente.js";

// itens: [{ p: produto_id, valor }]. -> { codigo, desconto, motivo, produtos }:
// motivo vazio = vale; produtos = os que recebem o desconto (null = todos)
export async function conferirCupom(codigo, itens) {
  const [r] = verificar(await db.rpc("conferir_cupom_itens", { p_codigo: codigo, p_itens: itens }));
  return { ...r, desconto: Number(r.desconto) };
}

// Cada cupom vem com "usos" e "descontado" (só pedidos pagos).
export async function listarCupons() {
  const [cupons, pedidos] = await Promise.all([
    db.from("cupons").select("id, codigo, tipo, valor, minimo, valido_ate, limite_usos, ativo, marca, produtos").order("criado_em", { ascending: false }).then(verificar),
    db.from("pedidos").select("cupom, desconto").not("cupom", "is", null)
      .in("status", ["pago", "pago_sem_estoque", "enviado", "entregue"]).then(verificar),
  ]);
  return cupons.map((c) => {
    const usados = pedidos.filter((p) => p.cupom === c.codigo);
    return { ...c, usos: usados.length, descontado: usados.reduce((s, p) => s + Number(p.desconto), 0) };
  });
}

// Lança erro com code "23505" se o código já existir.
export async function criarCupom(campos) {
  verificar(await db.from("cupons").insert(campos));
}

export async function ligarCupom(id, ativo) {
  verificar(await db.from("cupons").update({ ativo }).eq("id", id).select("id").single());
}

export async function excluirCupom(id) {
  verificar(await db.from("cupons").delete().eq("id", id));
}
