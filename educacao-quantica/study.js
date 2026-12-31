(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.GenialidadeStudy = api;
  if (typeof document !== "undefined") api.attach(document);
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const PLANCK = 6.62607015e-34; // J s, exato no SI
  const HBAR = PLANCK / (2 * Math.PI);
  const ELECTRON_MASS = 9.1093837139e-31; // kg
  const LIGHT_SPEED = 299792458; // m/s
  const HC_EV_NM = 1239.8419843320026; // eV nm

  function positiveFinite(value, name) {
    const validInputType = typeof value === "number"
      || (typeof value === "string" && value.trim() !== "");
    const number = validInputType ? Number(value) : Number.NaN;
    if (!Number.isFinite(number) || number <= 0) {
      throw new RangeError(name + " deve ser um número finito maior que zero.");
    }
    return number;
  }

  function finiteResult(value, name) {
    if (!Number.isFinite(value) || value <= 0) {
      throw new RangeError(name + " está fora da faixa numérica representável.");
    }
    return value;
  }

  function photonEnergyEv(wavelengthNm) {
    const wavelength = positiveFinite(wavelengthNm, "O comprimento de onda");
    return finiteResult(HC_EV_NM / wavelength, "A energia do fóton");
  }

  function deBroglieWavelengthNm(speedMetersPerSecond) {
    const speed = positiveFinite(speedMetersPerSecond, "A velocidade");
    if (speed >= 0.1 * LIGHT_SPEED) {
      throw new RangeError("Esta calculadora usa a aproximação não relativística: velocidade abaixo de 0,1 c.");
    }
    return finiteResult((PLANCK / (ELECTRON_MASS * speed)) * 1e9, "O comprimento de onda de de Broglie");
  }

  function minimumMomentumUncertainty(positionNm) {
    const position = positiveFinite(positionNm, "A incerteza de posição");
    return finiteResult(HBAR / (2 * position * 1e-9), "A incerteza de momento");
  }

  function scaleDescription(exponent) {
    const n = Number(exponent);
    if (!Number.isInteger(n) || n < -15 || n > -3) {
      throw new RangeError("A escala deve ser um expoente inteiro entre -15 e -3.");
    }
    if (n <= -13) {
      return {
        title: "Escala nuclear e subatômica",
        detail: "Núcleos atômicos e dimensões características de sistemas subatômicos. A descrição exige modelos nucleares e de partículas."
      };
    }
    if (n <= -10) {
      return {
        title: "Escala atômica",
        detail: "Dimensões características de átomos e distribuição de probabilidade dos elétrons em orbitais."
      };
    }
    if (n <= -8) {
      return {
        title: "Escala molecular e nanométrica",
        detail: "Moléculas, agregados, nanopartículas e estruturas em que efeitos de tamanho e confinamento podem ser relevantes."
      };
    }
    if (n <= -5) {
      return {
        title: "Escala microestrutural",
        detail: "Microestruturas, interfaces e componentes de materiais e dispositivos; propriedades coletivas emergem de muitos átomos."
      };
    }
    return {
      title: "Escala macroscópica",
      detail: "Componentes, sensores, circuitos e instrumentos. Os modelos quânticos ajudam a explicar propriedades que aparecem em escala maior."
    };
  }

  function normalizeSearch(value) {
    return String(value || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLocaleLowerCase("pt-BR")
      .trim();
  }

  function matchesConcept(content, query) {
    const normalizedQuery = normalizeSearch(query);
    if (!normalizedQuery) return true;
    return normalizeSearch(content).includes(normalizedQuery);
  }

  function formatNumber(value, digits) {
    return new Intl.NumberFormat("pt-BR", {
      maximumSignificantDigits: digits || 4
    }).format(value);
  }

  function setOutput(element, text, error) {
    if (!element) return;
    element.textContent = text;
    element.classList.toggle("is-error", Boolean(error));
  }

  function attach(doc) {
    if (!doc || doc.__genialidadeStudyAttached) return;
    doc.__genialidadeStudyAttached = true;

    const scale = doc.getElementById("scale-exponent");
    const scaleOutput = doc.getElementById("scale-readout");
    const updateScale = () => {
      if (!scale || !scaleOutput) return;
      try {
        const exponent = Number(scale.value);
        const info = scaleDescription(exponent);
        setOutput(scaleOutput, "10" + superscript(exponent) + " m — " + info.title + ". " + info.detail, false);
      } catch (error) {
        setOutput(scaleOutput, error.message, true);
      }
    };
    if (scale) {
      scale.addEventListener("input", updateScale);
      updateScale();
    }

    const conceptSearch = doc.getElementById("concept-search");
    const conceptCount = doc.getElementById("concept-count");
    const conceptCards = Array.from(doc.querySelectorAll("[data-concept]"));
    const updateConcepts = () => {
      if (!conceptSearch || !conceptCount) return;
      const query = conceptSearch.value;
      let visible = 0;
      conceptCards.forEach(card => {
        const matches = matchesConcept(card.textContent, query);
        card.hidden = !matches;
        if (matches) visible += 1;
      });
      conceptCount.textContent = visible
        ? visible + " de " + conceptCards.length + " conceitos exibidos"
        : "Nenhum conceito encontrado. Experimente outra palavra.";
    };
    if (conceptSearch && conceptCount) {
      conceptSearch.addEventListener("input", updateConcepts);
      updateConcepts();
    }

    const photonInput = doc.getElementById("photon-wavelength");
    const photonOutput = doc.getElementById("photon-result");
    const updatePhoton = () => {
      if (!photonInput || !photonOutput) return;
      try {
        const energy = photonEnergyEv(photonInput.value);
        setOutput(photonOutput, formatNumber(energy, 4) + " eV", false);
      } catch (error) {
        setOutput(photonOutput, error.message, true);
      }
    };
    if (photonInput) {
      photonInput.addEventListener("input", updatePhoton);
      updatePhoton();
    }

    const speedInput = doc.getElementById("electron-speed");
    const deBroglieOutput = doc.getElementById("debroglie-result");
    const updateDeBroglie = () => {
      if (!speedInput || !deBroglieOutput) return;
      try {
        const wavelength = deBroglieWavelengthNm(speedInput.value);
        setOutput(deBroglieOutput, formatNumber(wavelength, 4) + " nm", false);
      } catch (error) {
        setOutput(deBroglieOutput, error.message, true);
      }
    };
    if (speedInput) {
      speedInput.addEventListener("input", updateDeBroglie);
      updateDeBroglie();
    }

    const positionInput = doc.getElementById("position-uncertainty");
    const uncertaintyOutput = doc.getElementById("uncertainty-result");
    const updateUncertainty = () => {
      if (!positionInput || !uncertaintyOutput) return;
      try {
        const momentum = minimumMomentumUncertainty(positionInput.value);
        const scientific = momentum.toExponential(3).split("e");
        setOutput(uncertaintyOutput, scientific[0].replace(".", ",") + " × 10" + superscript(Number(scientific[1])) + " kg·m/s", false);
      } catch (error) {
        setOutput(uncertaintyOutput, error.message, true);
      }
    };
    if (positionInput) {
      positionInput.addEventListener("input", updateUncertainty);
      updateUncertainty();
    }
  }

  function superscript(value) {
    const digits = { "-": "⁻", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
    return String(value).split("").map(character => digits[character] || character).join("");
  }

  return {
    photonEnergyEv,
    deBroglieWavelengthNm,
    minimumMomentumUncertainty,
    scaleDescription,
    matchesConcept,
    attach
  };
});
