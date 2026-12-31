"use strict";

const test=require("node:test");
const assert=require("node:assert/strict");
require("../elements.js");
const data=globalThis.GenialidadeElements;

test("a tabela contém os vinte primeiros elementos em ordem",()=>{
  assert.equal(data.elements.length,20);
  data.elements.forEach((element,index)=>assert.equal(element.z,index+1));
});

test("configurações fundamentais representativas",()=>{
  const expected=new Map([
    [1,"1s¹"],[2,"1s²"],[3,"1s² 2s¹"],[6,"1s² 2s² 2p²"],
    [8,"1s² 2s² 2p⁴"],[10,"1s² 2s² 2p⁶"],
    [11,"1s² 2s² 2p⁶ 3s¹"],[18,"1s² 2s² 2p⁶ 3s² 3p⁶"],
    [19,"1s² 2s² 2p⁶ 3s² 3p⁶ 4s¹"],[20,"1s² 2s² 2p⁶ 3s² 3p⁶ 4s²"]
  ]);
  expected.forEach((value,z)=>assert.equal(data.calculateGroundState(z).configuration,value));
});

test("a contagem de elétrons confere com Z em todos os vinte elementos",()=>{
  data.elements.forEach((element)=>{
    const model=data.calculateGroundState(element.z);
    const count=model.orbitals.reduce((sum,sub)=>sum+sub.occupancy.reduce((a,b)=>a+b,0),0);
    assert.equal(count,element.z);
    assert.equal(model.shells.reduce((a,b)=>a+b,0),element.z);
  });
});

test("a regra de Hund distribui elétrons desemparelhados em orbitais p",()=>{
  const carbon=data.calculateGroundState(6);
  const oxygen=data.calculateGroundState(8);
  assert.deepEqual(carbon.orbitals.find((x)=>x.label==="2p").occupancy,[1,1,0]);
  assert.deepEqual(oxygen.orbitals.find((x)=>x.label==="2p").occupancy,[2,1,1]);
});

test("o princípio de Pauli limita cada orbital a dois elétrons",()=>{
  data.elements.forEach((element)=>{
    data.calculateGroundState(element.z).orbitals.forEach((sub)=>{
      sub.occupancy.forEach((count)=>assert.ok(count>=0 && count<=2));
    });
  });
});

test("potássio e cálcio ocupam o orbital 4s",()=>{
  assert.deepEqual(data.calculateGroundState(19).orbitals.at(-1),{label:"4s",principal:4,occupancy:[1]});
  assert.deepEqual(data.calculateGroundState(20).orbitals.at(-1),{label:"4s",principal:4,occupancy:[2]});
});

test("números atômicos fora do escopo são rejeitados",()=>{
  assert.equal(data.calculateGroundState(0),null);
  assert.equal(data.calculateGroundState(21),null);
  assert.equal(data.calculateGroundState(1.5),null);
  assert.equal(data.calculateGroundState(-1),null);
});

test("consulta de elemento rejeita coerções implícitas e números não inteiros", () => {
  for (const invalid of [true, false, [], [1], {}, "", "   ", 1.5, Number.NaN, Infinity]) {
    assert.equal(data.getElementByAtomicNumber(invalid), null);
    assert.equal(data.calculateGroundState(invalid), null);
  }
  assert.equal(data.getElementByAtomicNumber("1").symbol, "H");
});
