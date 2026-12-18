// Testes das regras do pedido: node --test supabase/functions/_compartilhado/
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  DadoInvalido, acharLink, enderecoEmTexto, itensInfinitePay, totais,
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
