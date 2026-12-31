"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const study = require("../study.js");

test("energia de fóton a 500 nm", () => {
  assert.ok(Math.abs(study.photonEnergyEv(500) - 2.479683968664005) < 1e-10);
});

test("energia do fóton cresce quando o comprimento de onda diminui", () => {
  assert.ok(study.photonEnergyEv(250) > study.photonEnergyEv(500));
});

test("comprimento de onda de de Broglie de elétron a 1e6 m/s", () => {
  const actual = study.deBroglieWavelengthNm(1e6);
  assert.ok(actual > 0.72 && actual < 0.74);
});

test("de Broglie rejeita velocidade fora da aproximação declarada", () => {
  assert.throws(() => study.deBroglieWavelengthNm(0.1 * 299792458), RangeError);
  assert.throws(() => study.deBroglieWavelengthNm(0), RangeError);
});

test("limite de incerteza para Δx = 0,1 nm", () => {
  const actual = study.minimumMomentumUncertainty(0.1);
  assert.ok(actual > 5.2e-25 && actual < 5.4e-25);
});

test("incerteza de momento aumenta quando Δx diminui", () => {
  assert.ok(study.minimumMomentumUncertainty(0.05) > study.minimumMomentumUncertainty(0.1));
});

test("explorador classifica escalas atômica, nuclear e nano", () => {
  assert.match(study.scaleDescription(-15).title, /nuclear/);
  assert.match(study.scaleDescription(-10).title, /atômica/);
  assert.match(study.scaleDescription(-9).title, /molecular/);
  assert.throws(() => study.scaleDescription(-2), RangeError);
});

test("limites das escalas são coerentes com a ordem de grandeza", () => {
  assert.match(study.scaleDescription(-13).title, /nuclear/);
  assert.match(study.scaleDescription(-12).title, /atômica/);
  assert.match(study.scaleDescription(-10).title, /atômica/);
  assert.match(study.scaleDescription(-9).title, /molecular/);
  assert.match(study.scaleDescription(-8).title, /molecular/);
  assert.match(study.scaleDescription(-7).title, /microestrutural/);
  assert.match(study.scaleDescription(-3).title, /macroscópica/);
});

test("calculadoras rejeitam entradas inválidas sem produzir números falsos", () => {
  assert.throws(() => study.photonEnergyEv(0), RangeError);
  assert.throws(() => study.photonEnergyEv(-500), RangeError);
  assert.throws(() => study.photonEnergyEv("não é número"), RangeError);
  assert.throws(() => study.minimumMomentumUncertainty(0), RangeError);
  assert.throws(() => study.minimumMomentumUncertainty(-1), RangeError);
});

test("pesquisa do glossário ignora acentos e diferenças entre maiúsculas e minúsculas", () => {
  assert.equal(study.matchesConcept("Princípio da incerteza", "incerteza"), true);
  assert.equal(study.matchesConcept("Espectroscopia e emissão", "EMISSAO"), true);
});

test("pesquisa do glossário aceita termos encontrados na explicação", () => {
  assert.equal(study.matchesConcept("Spin: propriedade quântica intrínseca", "intrínseca"), true);
  assert.equal(study.matchesConcept("Tunelamento quântico", "semicondutor"), false);
});

test("pesquisa vazia mantém todos os conceitos visíveis", () => {
  assert.equal(study.matchesConcept("Energia de um fóton", ""), true);
  assert.equal(study.matchesConcept("Energia de um fóton", "   "), true);
});

test("pesquisa remove marcas diacríticas sem alterar letras da palavra", () => {
  assert.equal(study.matchesConcept("Emissão de fótons", "EMISSAO"), true);
  assert.equal(study.matchesConcept("Princípio da incerteza", "PRINCIPIO"), true);
  assert.equal(study.matchesConcept("Estrutura atômica", "ATOMICA"), true);
  assert.equal(study.matchesConcept("Ação e reação", "ACAO"), true);
});

test("calculadoras rejeitam resultados que transbordam ou subfluem a faixa numérica", () => {
  assert.throws(() => study.photonEnergyEv(1e-320), RangeError);
  assert.throws(() => study.deBroglieWavelengthNm(1e-320), RangeError);
  assert.throws(() => study.minimumMomentumUncertainty(1e308), RangeError);
});

test("calculadoras retornam somente resultados positivos e finitos", () => {
  const values = [
    study.photonEnergyEv(500),
    study.deBroglieWavelengthNm(1e6),
    study.minimumMomentumUncertainty(0.1)
  ];
  values.forEach(value => {
    assert.equal(Number.isFinite(value), true);
    assert.ok(value > 0);
  });
});

test("calculadoras rejeitam coerções implícitas de booleanos, arrays e texto vazio", () => {
  for (const invalid of [true, false, [], [500], {}, "", "   "]) {
    assert.throws(() => study.photonEnergyEv(invalid), RangeError);
    assert.throws(() => study.deBroglieWavelengthNm(invalid), RangeError);
    assert.throws(() => study.minimumMomentumUncertainty(invalid), RangeError);
  }
  assert.ok(study.photonEnergyEv("500") > 0);
});
