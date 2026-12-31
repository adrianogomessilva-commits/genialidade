"use strict";

(function exposePhysics(root) {
  const RYDBERG_ENERGY_EV = 13.605693122994;
  const PLANCK_C_EV_NM = 1239.8419843320026;

  function computeHydrogenLikeTransition(atomicNumber, initialN, finalN) {
    const validInput = (value) => typeof value === "number"
      || (typeof value === "string" && value.trim() !== "");
    if (!validInput(atomicNumber) || !validInput(initialN) || !validInput(finalN)) return null;

    const z = Number(atomicNumber);
    const nInitial = Number(initialN);
    const nFinal = Number(finalN);

    if (!Number.isSafeInteger(z) || z < 1 || z > 118) return null;
    if (!Number.isSafeInteger(nInitial) || nInitial < 1) return null;
    if (!Number.isSafeInteger(nFinal) || nFinal < 1 || nInitial === nFinal) return null;

    const energyInitialEv = -(RYDBERG_ENERGY_EV * z * z) / (nInitial * nInitial);
    const energyFinalEv = -(RYDBERG_ENERGY_EV * z * z) / (nFinal * nFinal);
    const deltaEnergyEv = energyFinalEv - energyInitialEv;
    const photonEnergyEv = Math.abs(deltaEnergyEv);

    if (!Number.isFinite(photonEnergyEv) || photonEnergyEv <= 0) return null;
    const wavelengthNm = PLANCK_C_EV_NM / photonEnergyEv;
    if (!Number.isFinite(wavelengthNm) || wavelengthNm <= 0) return null;

    return Object.freeze({
      atomicNumber: z,
      initialN: nInitial,
      finalN: nFinal,
      energyInitialEv,
      energyFinalEv,
      deltaEnergyEv,
      photonEnergyEv,
      wavelengthNm,
      process: deltaEnergyEv > 0 ? "absorption" : "emission"
    });
  }

  root.GenialidadePhysics = Object.freeze({
    computeHydrogenLikeTransition,
    constants: Object.freeze({
      rydbergEnergyEv: RYDBERG_ENERGY_EV,
      planckTimesLightEvNm: PLANCK_C_EV_NM
    })
  });
})(globalThis);
