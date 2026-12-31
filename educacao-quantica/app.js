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

  const elementData = window.GenialidadeElements;
  const periodicTable = document.getElementById("periodicTable");
  const elementDetail = document.getElementById("elementDetail");
  const orbitalDiagram = document.getElementById("orbitalDiagram");

  function renderOrbitalDiagram(orbitals) {
    orbitalDiagram.replaceChildren();
    orbitals.forEach((subshell) => {
      subshell.occupancy.forEach((count, index) => {
        const item = document.createElement("div");
        item.className = "orbital-item";
        const box = document.createElement("div");
        box.className = "orbital-box";
        const arrows = count === 2 ? "↑↓" : count === 1 ? "↑" : "vazio";
        box.setAttribute("role", "img");
        box.setAttribute("aria-label", subshell.label + ", orbital " + (index + 1) + ": " + arrows);
        box.textContent = count === 2 ? "↑↓" : count === 1 ? "↑" : "·";
        const label = document.createElement("span");
        label.textContent = subshell.label + (subshell.occupancy.length > 1 ? " · " + (index + 1) : "");
        item.append(box, label);
        orbitalDiagram.append(item);
      });
    });
  }

  function selectElement(z) {
    const model = elementData.calculateGroundState(z);
    if (!model) return;
    periodicTable.querySelectorAll("button[data-z]").forEach((button) => {
      const selected = Number(button.dataset.z) === model.element.z;
      button.setAttribute("aria-pressed", String(selected));
      button.classList.toggle("selected", selected);
    });
    const heading = document.createElement("h3");
    heading.textContent = model.element.name + " (" + model.element.symbol + ")";
    const summary = document.createElement("p");
    summary.textContent = "Número atômico: " + model.element.z + " · Período: " +
      model.element.period + " · Grupo: " + model.element.group + " · Família: " + model.element.family;
    const configuration = document.createElement("p");
    configuration.className = "element-configuration";
    configuration.textContent = "Configuração eletrônica: " + model.configuration;
    const shells = document.createElement("p");
    shells.textContent = "Distribuição por camadas (K, L, M, N): " +
      model.shells.filter((count) => count > 0).join(" · ");
    elementDetail.replaceChildren(heading, summary, configuration, shells);
    renderOrbitalDiagram(model.orbitals);
  }

  if (elementData && periodicTable) {
    elementData.elements.forEach((element) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "element-tile position-p" + element.period + "-g" + element.group;
      button.dataset.z = String(element.z);
      button.setAttribute("aria-label", element.name + ", símbolo " + element.symbol +
        ", número atômico " + element.z + ", " + element.family);
      button.setAttribute("aria-pressed", "false");
      const number = document.createElement("span");
      number.className = "element-number";
      number.textContent = String(element.z);
      const symbol = document.createElement("strong");
      symbol.className = "element-symbol";
      symbol.textContent = element.symbol;
      const name = document.createElement("small");
      name.textContent = element.name;
      button.append(number, symbol, name);
      button.addEventListener("click", () => selectElement(element.z));
      periodicTable.append(button);
    });
    selectElement(1);
  }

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
