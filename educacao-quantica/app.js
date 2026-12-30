"use strict";

(() => {
  const tabs = Array.from(document.querySelectorAll('[role="tab"][data-tab]'));
  const panels = Array.from(document.querySelectorAll('[role="tabpanel"]'));

  function activateTab(tab, moveFocus = false) {
    tabs.forEach((item) => {
      const active = item === tab;
      item.classList.toggle("active", active);
      item.setAttribute("aria-selected", String(active));
      item.tabIndex = active ? 0 : -1;
    });

    panels.forEach((panel) => {
      panel.hidden = panel.id !== tab.getAttribute("aria-controls");
    });

    if (moveFocus) tab.focus();
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => activateTab(tab));
    tab.addEventListener("keydown", (event) => {
      let nextIndex = index;
      if (event.key === "ArrowRight") nextIndex = (index + 1) % tabs.length;
      else if (event.key === "ArrowLeft") nextIndex = (index - 1 + tabs.length) % tabs.length;
      else if (event.key === "Home") nextIndex = 0;
      else if (event.key === "End") nextIndex = tabs.length - 1;
      else return;

      event.preventDefault();
      activateTab(tabs[nextIndex], true);
    });
  });

  const element = document.getElementById("element");
  const elementInfo = document.getElementById("elementInfo");
  element.addEventListener("change", () => {
    elementInfo.textContent = element.value;
  });

  const species = document.getElementById("species");
  const initialN = document.getElementById("initialN");
  const finalN = document.getElementById("finalN");
  const transitionResult = document.getElementById("transitionResult");
  const physics = window.GenialidadePhysics;

  function formatNumber(value, digits = 5) {
    return value.toLocaleString("pt-BR", {
      minimumFractionDigits: 0,
      maximumFractionDigits: digits
    });
  }

  function updateTransition() {
    if (!physics || typeof physics.computeHydrogenLikeTransition !== "function") {
      transitionResult.textContent = "O módulo de cálculo não foi carregado. Atualize a página e tente novamente.";
      return;
    }

    const z = Number(species.value);
    const nInitial = Number(initialN.value);
    const nFinal = Number(finalN.value);
    const result = physics.computeHydrogenLikeTransition(z, nInitial, nFinal);

    if (!result) {
      transitionResult.textContent = "Escolha estados inicial e final diferentes para calcular uma transição.";
      return;
    }

    const name = species.options[species.selectedIndex].text.split(" — ")[0];
    const action = result.process === "emission" ? "emissão" : "absorção";
    transitionResult.textContent = [
      name + ": n = " + nInitial + " → n = " + nFinal + " (" + action + ").",
      "Energia do fóton: " + formatNumber(result.photonEnergyEv) + " eV.",
      "Comprimento de onda estimado: " + formatNumber(result.wavelengthNm, 4) + " nm.",
      "Energia inicial: " + formatNumber(result.energyInitialEv) + " eV; energia final: " + formatNumber(result.energyFinalEv) + " eV."
    ].join("\n");
  }

  [species, initialN, finalN].forEach((control) => {
    control.addEventListener("change", updateTransition);
  });
  updateTransition();

  document.querySelectorAll(".answer[data-correct]").forEach((button) => {
    button.addEventListener("click", () => {
      const feedback = document.getElementById("feedback");
      feedback.textContent = button.dataset.correct === "true"
        ? "Correto. O espectro contém linhas associadas a transições entre estados de energia."
        : "Ainda não. Procure uma evidência ligada à absorção ou emissão de luz.";
    });
  });

  const generateButton = document.getElementById("generateHypothesis");
  generateButton.addEventListener("click", () => {
    const phenomenon = document.getElementById("phenomenon").value.trim();
    const variable = document.getElementById("variable").value.trim();
    const measurement = document.getElementById("measurement").value.trim();
    const output = document.getElementById("hypothesisOutput");

    if (!phenomenon || !variable || !measurement) {
      output.textContent = "Preencha os três campos para montar um roteiro de hipótese.";
      return;
    }

    output.textContent =
      "Pergunta: como " + variable + " se relaciona com " + phenomenon + "? " +
      "Hipótese a testar: ao variar " + variable + ", espera-se uma mudança observável em " +
      measurement + ". Método: definir condições controladas, registrar medidas e incertezas, " +
      "comparar os resultados com uma previsão teórica e repetir o procedimento. " +
      "Este roteiro não antecipa o resultado.";
  });
})();
