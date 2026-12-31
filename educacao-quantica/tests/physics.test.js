"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
require("../physics.js");

const physics = globalThis.GenialidadePhysics;
const calculate = physics.computeHydrogenLikeTransition;

test("H: transição n=3 para n=2 é emissão e produz linha na região visível", () => {
  const result = calculate(1, 3, 2);
  assert.ok(result);
  assert.equal(result.process, "emission");
  assert.ok(Math.abs(result.photonEnergyEv - 1.88968) < 0.0001);
  assert.ok(result.wavelengthNm > 650 && result.wavelengthNm < 660);
});

test("He+ tem quatro vezes a diferença de energia de H para a mesma transição", () => {
  const hydrogen = calculate(1, 3, 2);
  const heliumIon = calculate(2, 3, 2);
  assert.ok(Math.abs(heliumIon.photonEnergyEv / hydrogen.photonEnergyEv - 4) < 1e-12);
});

test("subir de nível representa absorção", () => {
  const result = calculate(1, 2, 3);
  assert.ok(result);
  assert.equal(result.process, "absorption");
  assert.ok(result.deltaEnergyEv > 0);
});

test("estados iguais não representam uma transição", () => {
  assert.equal(calculate(1, 2, 2), null);
});

test("números atômicos e níveis inválidos são rejeitados", () => {
  assert.equal(calculate(0, 2, 1), null);
  assert.equal(calculate(119, 2, 1), null);
  assert.equal(calculate(1, 0, 1), null);
  assert.equal(calculate(1, 2.5, 1), null);
  assert.equal(calculate(1, 2, -1), null);
});

test("comprimento de onda corresponde à relação hc dividido pela energia", () => {
  const result = calculate(3, 4, 2);
  assert.ok(result);
  assert.ok(Math.abs(result.wavelengthNm * result.photonEnergyEv - physics.constants.planckTimesLightEvNm) < 1e-9);
});

test("transições inversas têm a mesma energia e comprimento de onda", () => {
  const emission = calculate(1, 4, 2);
  const absorption = calculate(1, 2, 4);
  assert.equal(emission.process, "emission");
  assert.equal(absorption.process, "absorption");
  assert.ok(Math.abs(emission.photonEnergyEv - absorption.photonEnergyEv) < 1e-12);
  assert.ok(Math.abs(emission.wavelengthNm - absorption.wavelengthNm) < 1e-10);
});

test("resultados publicados são imutáveis", () => {
  const result = calculate(1, 3, 2);
  assert.ok(Object.isFrozen(result));
  assert.throws(() => { result.photonEnergyEv = 0; }, TypeError);
});

test("entrada não finita ou fora do domínio inteiro seguro é rejeitada", () => {
  assert.equal(calculate(Number.NaN, 2, 1), null);
  assert.equal(calculate(Number.POSITIVE_INFINITY, 2, 1), null);
  assert.equal(calculate(1, Number.MAX_SAFE_INTEGER + 1, 1), null);
  assert.equal(calculate(1, 2, Number.NaN), null);
});

test("entrada não numérica por coerção implícita é rejeitada", () => {
  for (const invalid of [true, false, [], [1], {}, "", "   "]) {
    assert.equal(calculate(invalid, 2, 1), null);
    assert.equal(calculate(1, invalid, 1), null);
    assert.equal(calculate(1, 2, invalid), null);
  }
  assert.ok(calculate("1", "3", "2"));
});

test("comprimento de onda espectral permanece finito e positivo em níveis extremos válidos", () => {
  for (const [initialN, finalN] of [[3, 2], [Number.MAX_SAFE_INTEGER, 1], [Number.MAX_SAFE_INTEGER, Number.MAX_SAFE_INTEGER - 1]]) {
    const result = calculate(1, initialN, finalN);
    assert.ok(result);
    assert.ok(Number.isFinite(result.wavelengthNm));
    assert.ok(result.wavelengthNm > 0);
  }
});
