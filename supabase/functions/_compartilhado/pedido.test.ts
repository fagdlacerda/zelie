// Testes das regras do pedido: node --test supabase/functions/_compartilhado/
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  DadoInvalido, acharLink, calcularEmbrulho, enderecoEmTexto, itensInfinitePay, quantosEmbrulhos, totais,
  validarEndereco, validarNome, validarWhatsapp,
} from "./pedido.ts";

test("WhatsApp: aceita vários formatos e guarda só os dígitos com DDD", () => {
  assert.equal(validarWhatsapp("(62) 99999-8888"), "62999998888");
  assert.equal(validarWhatsapp("+55 62 99999-8888"), "62999998888");
  assert.equal(validarWhatsapp("6233334444"), "6233334444"); // fixo
  for (const ruim of ["99999-8888", "", "0629999988881", "abc", "(01) 99999-8888"]) {
    assert.throws(() => validarWhatsapp(ruim), DadoInvalido, ruim);
  }
});

test("nome: limpa espaços e exige 2 letras", () => {
  assert.equal(validarNome("  Maria   da\nSilva "), "Maria da Silva");
  assert.throws(() => validarNome(" a "), DadoInvalido);
  assert.equal(validarNome("x".repeat(500)).length, 100);
});

test("endereço: rua e bairro do CEP têm prioridade; número obrigatório", () => {
  const e = validarEndereco({ rua: "outra", numero: " 12 ", complemento: "apto 3" }, { logradouro: "Rua 1", bairro: "Centro" });
  assert.deepEqual(e, { rua: "Rua 1", numero: "12", complemento: "apto 3", bairro: "Centro" });
  assert.equal(enderecoEmTexto(e), "Rua 1, 12, apto 3 - Centro");
  // CEP da cidade toda: a cliente digita rua e bairro
  assert.equal(enderecoEmTexto(validarEndereco({ rua: "Av. B", bairro: "Vila", numero: "s/n" }, { logradouro: "", bairro: "" })), "Av. B, s/n - Vila");
  assert.throws(() => validarEndereco({ numero: "" }, { logradouro: "Rua 1", bairro: "Centro" }), DadoInvalido);
  assert.throws(() => validarEndereco({ numero: "1" }, { logradouro: "", bairro: "" }), DadoInvalido);
});

test("totais em centavos, sem erro de arredondamento", () => {
  const t = totais([{ descricao: "a", quantidade: 3, preco: 0.1 }, { descricao: "b", quantidade: 1, preco: 0.2 }], 27.93);
  assert.deepEqual(t, { subtotal: 0.5, frete: 27.93, total: 28.43, totalCentavos: 2843 });
});

test("itens da InfinitePay: preço em centavos, frete como item, presente anotado", () => {
  const itens = [{ descricao: "Pijama (M)", quantidade: 2, preco: 89.9 }];
  assert.deepEqual(itensInfinitePay(itens, 27.93, "PAC (Correios)", true), [
    { quantity: 2, price: 8990, description: "Pijama (M) (embalagem para presente)" },
    { quantity: 1, price: 2793, description: "Frete: PAC (Correios)" },
  ]);
  // frete a combinar (0) não entra
  assert.equal(itensInfinitePay(itens, 0, "Entrega", false).length, 1);
});

test("acha o endereço do link na resposta da InfinitePay", () => {
  assert.equal(acharLink({ url: "https://checkout.infinitepay.io/zelie/abc" }), "https://checkout.infinitepay.io/zelie/abc");
  assert.equal(acharLink({ data: { qualquer: "https://checkout.infinitepay.io/x" } }), "https://checkout.infinitepay.io/x");
  assert.equal(acharLink({ url: "https://site-estranho.com/x" }), null);
  assert.equal(acharLink(null), null);
});

test("embrulho: quantos são cobrados em cada modo", () => {
  assert.equal(quantosEmbrulhos(3, "junto", 1, 4), 1);
  assert.equal(quantosEmbrulhos(5, "junto", 1, 4), 2);   // não cabe em um só
  assert.equal(quantosEmbrulhos(5, "cada", 1, 4), 5);
  assert.equal(quantosEmbrulhos(5, "jeito", 3, 4), 3);
  assert.equal(quantosEmbrulhos(5, "jeito", 1, 4), 2);   // abaixo do mínimo
  assert.equal(quantosEmbrulhos(5, "jeito", 99, 4), 5);  // acima de um por item
  assert.equal(quantosEmbrulhos(5, "jeito", -3, 4), 2);
});

test("embrulho: confere itens, preço e recado; soma no total e no link", () => {
  const sacola = [
    { produtoId: 1, variacaoId: 10, descricao: "Pijama (M)", quantidade: 2, preco: 89.9 },
    { produtoId: 2, variacaoId: 20, descricao: "Gloss", quantidade: 1, preco: 20 },
  ];
  const config = { ativo: true, preco: 8.5, max_itens: 4 };
  const pedir = (extra: object, c: typeof config | null = config) =>
    calcularEmbrulho({ itens: [{ p: 1, v: 10, q: 1 }, { p: 2, v: null, q: 1 }], modo: "cada", preco: 8.5, ...extra }, sacola, c);

  assert.equal(calcularEmbrulho(null, sacola, config), null);
  const e = pedir({ recado: "  laço\nrosa " })!;
  assert.equal(e.quantos, 2);
  assert.equal(e.total, 17);
  assert.deepEqual(e.detalhe, {
    modo: "cada", preco: 8.5, recado: "laço rosa",
    itens: [{ descricao: "Pijama (M)", quantidade: 1 }, { descricao: "Gloss", quantidade: 1 }],
  });
  const t = totais(sacola, 10, e.total);
  assert.equal(t.total, 226.8);
  const link = itensInfinitePay(sacola, 10, "PAC", false, e);
  assert.equal(link.reduce((s, i) => s + i.quantity * i.price, 0), t.totalCentavos); // o link cobra igual ao pedido

  assert.throws(() => pedir({}, { ...config, ativo: false }), DadoInvalido);
  assert.throws(() => pedir({}, null), DadoInvalido);
  assert.throws(() => pedir({ preco: 1 }), /mudou/);
  assert.throws(() => pedir({ preco: undefined }), /mudou/);
  assert.throws(() => pedir({ modo: "jeito" }), /Conte como/);
  for (const itens of [[], [{ p: 1, v: 10, q: 3 }], [{ p: 9, v: 1, q: 1 }], [{ p: 1, v: 10, q: 1 }, { p: 1, v: 10, q: 1 }], [null], "x"]) {
    assert.throws(() => pedir({ itens }), DadoInvalido);
  }
});

test("cupom: total com desconto e link cobrando exatamente o mesmo", () => {
  const itens = [{ descricao: "Pijama (M)", quantidade: 3, preco: 33.33 }, { descricao: "Gloss", quantidade: 1, preco: 0.01 }];
  const t = totais(itens, 23, 0, 10.01);
  assert.equal(t.subtotal, 100);
  assert.equal(t.total, 112.99);
  const link = itensInfinitePay(itens, 23, "PAC", false, null, { codigo: "ZELIE10", desconto: 10.01 });
  assert.equal(link[0].description, "Cupom ZELIE10: 3x Pijama (M), 1x Gloss");
  assert.equal(link.reduce((s, i) => s + i.quantity * i.price, 0), t.totalCentavos);
  // 100% de desconto: só sobra o frete
  assert.deepEqual(itensInfinitePay(itens, 23, "PAC", false, null, { codigo: "X", desconto: 100 }),
    [{ quantity: 1, price: 2300, description: "Frete: PAC" }]);
});
