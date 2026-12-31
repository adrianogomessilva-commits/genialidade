"use strict";

(function exposeElements(root) {
  const elements = [
    {z:1,symbol:"H",name:"Hidrogênio",family:"Não metal",period:1,group:1},
    {z:2,symbol:"He",name:"Hélio",family:"Gás nobre",period:1,group:18},
    {z:3,symbol:"Li",name:"Lítio",family:"Metal alcalino",period:2,group:1},
    {z:4,symbol:"Be",name:"Berílio",family:"Metal alcalinoterroso",period:2,group:2},
    {z:5,symbol:"B",name:"Boro",family:"Metaloide",period:2,group:13},
    {z:6,symbol:"C",name:"Carbono",family:"Não metal",period:2,group:14},
    {z:7,symbol:"N",name:"Nitrogênio",family:"Não metal",period:2,group:15},
    {z:8,symbol:"O",name:"Oxigênio",family:"Não metal",period:2,group:16},
    {z:9,symbol:"F",name:"Flúor",family:"Halogênio",period:2,group:17},
    {z:10,symbol:"Ne",name:"Neônio",family:"Gás nobre",period:2,group:18},
    {z:11,symbol:"Na",name:"Sódio",family:"Metal alcalino",period:3,group:1},
    {z:12,symbol:"Mg",name:"Magnésio",family:"Metal alcalinoterroso",period:3,group:2},
    {z:13,symbol:"Al",name:"Alumínio",family:"Metal pós-transição",period:3,group:13},
    {z:14,symbol:"Si",name:"Silício",family:"Metaloide",period:3,group:14},
    {z:15,symbol:"P",name:"Fósforo",family:"Não metal",period:3,group:15},
    {z:16,symbol:"S",name:"Enxofre",family:"Não metal",period:3,group:16},
    {z:17,symbol:"Cl",name:"Cloro",family:"Halogênio",period:3,group:17},
    {z:18,symbol:"Ar",name:"Argônio",family:"Gás nobre",period:3,group:18},
    {z:19,symbol:"K",name:"Potássio",family:"Metal alcalino",period:4,group:1},
    {z:20,symbol:"Ca",name:"Cálcio",family:"Metal alcalinoterroso",period:4,group:2}
  ];
  const order = [
    {label:"1s",n:1,orbitals:1,capacity:2},
    {label:"2s",n:2,orbitals:1,capacity:2},
    {label:"2p",n:2,orbitals:3,capacity:6},
    {label:"3s",n:3,orbitals:1,capacity:2},
    {label:"3p",n:3,orbitals:3,capacity:6},
    {label:"4s",n:4,orbitals:1,capacity:2}
  ];
  const superscript = ["⁰","¹","²","³","⁴","⁵","⁶"];

  function getElementByAtomicNumber(value) {
    const validInput = typeof value === "number"
      || (typeof value === "string" && value.trim() !== "");
    if (!validInput) return null;
    const atomicNumber = Number(value);
    if (!Number.isSafeInteger(atomicNumber)) return null;
    return elements.find((element) => element.z === atomicNumber) || null;
  }

  function calculateGroundState(value) {
    const element = getElementByAtomicNumber(value);
    if (!element) return null;
    let remaining = element.z;
    const shells = [0,0,0,0];
    const orbitals = [];
    const configuration = [];

    order.forEach((subshell) => {
      const count = Math.min(remaining, subshell.capacity);
      if (count <= 0) return;
      const occupancy = Array(subshell.orbitals).fill(0);
      let left = count;
      for (let i=0; i<occupancy.length && left>0; i+=1) { occupancy[i]=1; left-=1; }
      for (let i=0; i<occupancy.length && left>0; i+=1) { occupancy[i]=2; left-=1; }
      orbitals.push(Object.freeze({label:subshell.label,principal:subshell.n,occupancy:Object.freeze(occupancy)}));
      configuration.push(subshell.label + superscript[count]);
      shells[subshell.n-1] += count;
      remaining -= count;
    });
    if (remaining !== 0) return null;
    return Object.freeze({
      element,
      configuration:configuration.join(" "),
      shells:Object.freeze(shells),
      orbitals:Object.freeze(orbitals)
    });
  }

  root.GenialidadeElements = Object.freeze({
    elements:Object.freeze(elements.map((item)=>Object.freeze(item))),
    getElementByAtomicNumber,
    calculateGroundState
  });
})(globalThis);
