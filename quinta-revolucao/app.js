"use strict";

(() => {
  const scenarios = {
    credential: {
      title: "Credencial de laboratório fora do escopo",
      signal: "Uma credencial sintética tentou acessar um recurso não autorizado.",
      policy: "A política de menor privilégio negou a solicitação.",
      response: "A sessão fictícia foi encerrada e o evento foi encaminhado à auditoria.",
      outcome: "Solicitação negada · ambiente de teste preservado"
    },
    integrity: {
      title: "Alteração inesperada em componente de teste",
      signal: "O hash simulado de um arquivo de laboratório divergiu da referência.",
      policy: "A verificação de integridade marcou o componente para revisão.",
      response: "A cópia de teste foi isolada; nenhuma versão de produção foi tocada.",
      outcome: "Componente isolado · revisão humana necessária"
    },
    agent: {
      title: "Agente solicita uma permissão que não possui",
      signal: "Um agente fictício pediu uma ferramenta fora de seu contrato.",
      policy: "O serviço independente de autorização recusou a elevação de privilégio.",
      response: "A tarefa foi suspensa e o pedido foi registrado para análise.",
      outcome: "Permissão negada · tarefa suspensa"
    }
  };

  const select = document.querySelector("#scenario");
  const runButton = document.querySelector("#run-scenario");
  const resetButton = document.querySelector("#reset-lab");
  const log = document.querySelector("#event-log");
  const message = document.querySelector("#result-message");
  const runsCount = document.querySelector("#runs-count");
  const blockedCount = document.querySelector("#blocked-count");
  const externalCount = document.querySelector("#external-count");

  if (!select || !runButton || !resetButton || !log || !message) return;

  let runs = 0;
  let blocked = 0;

  function addLog(title, details) {
    const item = document.createElement("li");
    const heading = document.createElement("strong");
    const body = document.createElement("span");
    heading.textContent = title;
    body.textContent = details;
    item.append(heading, body);
    log.prepend(item);
  }

  function runScenario() {
    const scenario = scenarios[select.value];
    if (!scenario) {
      message.textContent = "Cenário desconhecido. Nenhuma ação foi executada.";
      return;
    }

    runs += 1;
    blocked += 1;
    runsCount.textContent = String(runs);
    blockedCount.textContent = String(blocked);
    externalCount.textContent = "0";

    addLog("SINAL · " + scenario.title, scenario.signal);
    addLog("POLÍTICA · Ação negada", scenario.policy);
    addLog("RESPOSTA · Contenção simulada", scenario.response);
    message.textContent = scenario.outcome + ". Nenhuma comunicação externa ocorreu.";
  }

  function resetLab() {
    runs = 0;
    blocked = 0;
    runsCount.textContent = "0";
    blockedCount.textContent = "0";
    externalCount.textContent = "0";
    log.replaceChildren();
    const empty = document.createElement("li");
    empty.className = "log-empty";
    empty.textContent = "Nenhum cenário executado. Escolha uma avaliação para iniciar a demonstração.";
    log.append(empty);
    message.textContent = "Demonstração reiniciada. Ambiente local sem conexões externas.";
  }

  runButton.addEventListener("click", runScenario);
  resetButton.addEventListener("click", resetLab);
})();
