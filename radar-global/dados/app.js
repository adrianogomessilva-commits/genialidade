"use strict";
const API="https://radar-global-collector-dev.genialidadesystem.workers.dev";
const state={regions:[],indicators:[],source:null};
const $=id=>document.getElementById(id);
function el(tag,cls,txt){const node=document.createElement(tag);if(cls)node.className=cls;if(txt!==undefined)node.textContent=txt;return node;}
function fmtDate(value){if(!value)return"—";const d=new Date(value);return Number.isNaN(d.getTime())?String(value):d.toLocaleString("pt-BR",{timeZone:"America/Sao_Paulo"});}
function fmtAge(value){return value===null?"—":Number(value).toFixed(1)+" h";}
async function get(path){const response=await fetch(API+path,{headers:{Accept:"application/json"}});if(!response.ok)throw new Error("HTTP "+response.status+" ao consultar "+path);return response.json();}
function renderRegions(items){
 const root=$("regions");root.replaceChildren();
 for(const item of items){
  const card=el("article","card");card.append(el("h2","",item.regionName));
  const state=item.collectionFreshness||{};card.append(el("div","status "+(state.state||"unavailable"),state.label||"Sem estado"));
  card.append(el("p","muted","Último período com valor: "+(item.latestReferencePeriod||"—")));
  const run=item.latestRun||{};
  card.append(el("p","muted","Última coleta bem-sucedida: "+fmtDate(run.last_success_at)));
  card.append(el("p","muted","Atualização informada pela API: "+(run.source_data_last_updated||"não informada")));
  card.append(el("small","",item.coverageNote||""));
  root.append(card);
 }
}
function updateCountries(){
 const region=state.regions.find(x=>x.id===$("region").value);const select=$("country");select.replaceChildren(el("option","","Todos da região"));
 for(const country of (region?.countries||[])){const option=el("option","",country.name+" ("+country.code+")");option.value=country.code;select.append(option);}
}
async function loadSeries(){
 const region=$("region").value;const country=$("country").value;const indicator=$("indicator").value;
 const params=new URLSearchParams({region});if(country)params.set("country",country);if(indicator)params.set("indicator",indicator);
 const body=$("observations");body.replaceChildren(el("tr","",""));
 try{
  const data=await get("/api/series?"+params.toString());body.replaceChildren();
  $("result-count").textContent=data.count+" observações retornadas · "+data.coverageNote;
  if(!data.observations.length){body.append(el("tr",""));body.lastChild.append(el("td","", "Nenhuma observação armazenada até o momento. A coleta depende da próxima execução agendada."));body.lastChild.firstChild.colSpan=6;return;}
  for(const row of data.observations){
   const tr=el("tr");tr.append(el("td","",row.country_name||row.country_code));
   const indicatorInfo=state.indicators.find(x=>x.code===row.indicator_code);tr.append(el("td","",indicatorInfo?.name||row.indicator_code));
   tr.append(el("td","",row.reference_period));
   tr.append(el("td","",row.value===null||row.value_status!=="available"?"Indisponível":Number(row.value).toLocaleString("pt-BR",{maximumFractionDigits:4})+" "+(indicatorInfo?.unit||"")));
   tr.append(el("td","",String(row.version)));
   tr.append(el("td","",fmtDate(row.first_seen_at)));
   body.append(tr);
  }
 }catch(error){body.replaceChildren();const tr=el("tr");const td=el("td","", "Não foi possível consultar as séries: "+error.message);td.colSpan=6;tr.append(td);body.append(tr);$("result-count").textContent="Consulta indisponível.";}
}
async function loadVersions(){
 const region=$("region").value;const country=$("country").value;const indicator=$("indicator").value;
 const params=new URLSearchParams({region});if(country)params.set("country",country);if(indicator)params.set("indicator",indicator);
 const body=$("versions");body.replaceChildren();
 try{
  const data=await get("/api/versions?"+params.toString());
  $("version-count").textContent=data.count+" capturas arquivadas · "+data.historyMeaning;
  if(!data.versions.length){const tr=el("tr");const td=el("td","","Nenhuma versão foi coletada ainda.");td.colSpan=6;tr.append(td);body.append(tr);return;}
  for(const row of data.versions){
   const tr=el("tr");
   tr.append(el("td","",row.country_name||row.country_code));
   const indicatorInfo=state.indicators.find(x=>x.code===row.indicator_code);
   tr.append(el("td","",indicatorInfo?.name||row.indicator_code));
   tr.append(el("td","",row.reference_period));
   tr.append(el("td","",String(row.version)));
   tr.append(el("td","",row.value===null||row.value_status!=="available"?"Indisponível":Number(row.value).toLocaleString("pt-BR",{maximumFractionDigits:4})+" "+(indicatorInfo?.unit||"")));
   tr.append(el("td","",fmtDate(row.captured_at)));
   body.append(tr);
  }
 }catch(error){
  const tr=el("tr");const td=el("td","","Não foi possível consultar o histórico: "+error.message);td.colSpan=6;tr.append(td);body.append(tr);
  $("version-count").textContent="Histórico indisponível.";
 }
}
async function load(){
 try{
  const [catalog,status]=await Promise.all([get("/api/regions"),get("/api/status")]);
  state.regions=catalog.regions||[];state.indicators=catalog.indicators||[];state.source=catalog.source;
  $("connection").textContent="API conectada · fonte "+(state.source?.name||"World Bank WDI")+" · consulta somente leitura.";
  const indicatorSelect=$("indicator");for(const indicator of state.indicators){const option=el("option","",indicator.name);option.value=indicator.code;indicatorSelect.append(option);}
  renderRegions(status.regions||[]);updateCountries();await Promise.all([loadSeries(),loadVersions()]);
  $("region").addEventListener("change",()=>{updateCountries();loadSeries();loadVersions();});
  $("country").addEventListener("change",()=>{loadSeries();loadVersions();});$("indicator").addEventListener("change",()=>{loadSeries();loadVersions();});
 }catch(error){$("connection").textContent="API ainda não respondeu: "+error.message+". O painel não exibirá dados fictícios."; $("result-count").textContent="Sem conexão com o coletor.";}
 try{
  const report=await get("/api/report/latest");
  $("report").textContent="Relatório de "+report.reportDate+" · versão "+report.reportVersion+" · gerado em "+fmtDate(report.generatedAt)+" · estado geral da coleta: "+report.overallCollectionStatus+"\\nLinhas recebidas: "+report.totals.rowsReceived+" · novas versões: "+report.totals.newVersions+" · revisões: "+report.totals.revisedVersions+" · falhas: "+report.totals.failedRuns+" · coletas parciais: "+report.totals.partialRuns;
  const history=await get("/api/report/versions?date="+encodeURIComponent(report.reportDate));
  const body=$("report-versions");body.replaceChildren();
  $("report-version-count").textContent=history.count+" versões arquivadas para "+history.reportDate+". Uma nova versão só é criada quando o conteúdo da consolidação muda.";
  if(!history.versions.length){const tr=el("tr");const td=el("td","","Nenhuma versão arquivada.");td.colSpan=6;tr.append(td);body.append(tr);}
  for(const item of history.versions){
   const tr=el("tr");
   tr.append(el("td","",String(item.version)));
   tr.append(el("td","",fmtDate(item.generatedAt)));
   tr.append(el("td","",item.status));
   tr.append(el("td","",String(item.totals?.rowsReceived??"—")));
   tr.append(el("td","",String(item.totals?.newVersions??"—")));
   tr.append(el("td","",String(item.totals?.revisedVersions??"—")));
   body.append(tr);
  }
 }catch(error){
  $("report").textContent="A consolidação diária ainda não está disponível: "+error.message+". Nenhum relatório foi inventado.";
  $("report-version-count").textContent="Histórico de relatórios indisponível.";
 }
}
load();
