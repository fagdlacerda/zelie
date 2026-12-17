// Testes das regras de frete. Rodar (Node 24+): node --test supabase/functions/_compartilhado/
import { test } from "node:test";
import assert from "node:assert/strict";
import { cepValido, ehEntregaLocal, entregaHoje, horaEmGoiania, montarVolumes, normalizar } from "./frete.ts";

const pijama = { pesoG: null, pesoCategoriaG: 350, itensPorCaixa: 2, preco: 120 };
const gloss = { pesoG: null, pesoCategoriaG: 50, itensPorCaixa: 20, preco: 25 };
const bodySplash = { pesoG: null, pesoCategoriaG: 320, itensPorCaixa: 6, preco: 40 };

test("cidades da entrega local", () => {
  assert.equal(ehEntregaLocal("Goiânia", "GO"), true);
  assert.equal(ehEntregaLocal("Aparecida de Goiânia", "GO"), true);
  assert.equal(ehEntregaLocal("Senador Canedo", "GO"), false);
  assert.equal(ehEntregaLocal("Goiânia", "SP"), false); // não existe, mas a UF tem que ser GO
  assert.equal(normalizar("  GOIÂNIA "), "goiania");
});

test("CEP só com 8 números", () => {
  assert.equal(cepValido("01001000"), true);
  assert.equal(cepValido("01001-000"), false);
  assert.equal(cepValido("0100100"), false);
});

test("1 pijama = 1 caixa, 350 g + 200 g da caixa", () => {
  const r = montarVolumes([{ ...pijama, quantidade: 1 }]);
  assert.equal(r.caixas, 1);
  assert.equal(r.pesoTotalG, 550);
  assert.deepEqual(r.volumes[0], { width: 25, height: 10, length: 25, weight: 0.55, insurance: 120 });
});

test("2 pijamas ainda cabem em 1 caixa; 3 pijamas = 2 caixas", () => {
  assert.equal(montarVolumes([{ ...pijama, quantidade: 2 }]).caixas, 1);
  const tres = montarVolumes([{ ...pijama, quantidade: 3 }]);
  assert.equal(tres.caixas, 2);
  assert.equal(tres.pesoTotalG, 3 * 350 + 2 * 200);
  assert.equal(tres.volumes.length, 2);
  assert.equal(tres.volumes[0].weight, 0.725); // 1050/2 + 200 = 725 g
});

test("2 pijamas + 1 gloss: o gloss ocupa pouco mas passa de uma caixa", () => {
  // 2/2 + 1/20 = 1.05 -> 2 caixas (regra conservadora)
  assert.equal(montarVolumes([{ ...pijama, quantidade: 2 }, { ...gloss, quantidade: 1 }]).caixas, 2);
});

test("3 body splash = metade de uma caixa; 6 = uma caixa (sem erro de arredondamento)", () => {
  assert.equal(montarVolumes([{ ...bodySplash, quantidade: 3 }]).caixas, 1);
  assert.equal(montarVolumes([{ ...bodySplash, quantidade: 6 }]).caixas, 1);
  assert.equal(montarVolumes([{ pesoG: 100, pesoCategoriaG: 100, itensPorCaixa: 3, preco: 1, quantidade: 3 }]).caixas, 1);
});

test("peso próprio do produto vence o da categoria; categoria vazia usa padrão", () => {
  assert.equal(montarVolumes([{ ...gloss, pesoG: 500, quantidade: 1 }]).pesoTotalG, 700);
  assert.equal(montarVolumes([{ pesoG: null, pesoCategoriaG: null, itensPorCaixa: null, preco: 10, quantidade: 1 }]).pesoTotalG, 500);
});

test("corte das 16h no horário de Goiânia (UTC-3)", () => {
  assert.equal(horaEmGoiania(new Date("2026-12-17T18:59:00Z")), 15);
  assert.equal(entregaHoje(new Date("2026-12-17T18:59:00Z")), true);   // 15:59
  assert.equal(entregaHoje(new Date("2026-12-17T19:00:00Z")), false);  // 16:00
  assert.equal(entregaHoje(new Date("2026-12-18T02:30:00Z")), false);  // 23:30 do dia 17
  assert.equal(entregaHoje(new Date("2026-12-18T03:30:00Z")), true);   // 00:30 do dia 18
});
