import {SOURCE,INDICATORS,REGIONS,CRON_JOBS,REGION_BY_ID,INDICATOR_BY_CODE} from "./catalog.mjs";
const CORS={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Methods":"GET, OPTIONS","Access-Control-Allow-Headers":"Content-Type","Content-Type":"application/json; charset=utf-8"};
const json=(data,status=200,headers={})=>new Response(JSON.stringify(data),{status,headers:{...CORS,...headers}});
const now=()=>new Date().toISOString();
export function classifyFreshness(run,nowMs=Date.now()){
 if(!run)return{state:"unavailable",label:"Sem coleta registrada",ageHours:null};
 const t=run.last_success_at?Date.parse(run.last_success_at):NaN;
 if(!Number.isFinite(t))return{state:"unavailable",label:"Nenhuma coleta bem-sucedida",ageHours:null};
 const ageHours=Math.max(0,(nowMs-t)/3600000);
 if(ageHours>72)return{state:"unavailable",label:"Coleta desatualizada",ageHours};
 if(run.status!=="success"||ageHours>36)return{state:"delayed",label:"Coleta atrasada ou parcial",ageHours};
 return{state:"current",label:"Coleta recente",ageHours};
}
export function normalizeObservation(record,regionId,country){
 const period=String(record?.date??"");
 if(!/^\d{4}$/.test(period))throw new Error("Período anual inválido recebido da fonte.");
 const code=record?.indicator?.id;
 if(!INDICATOR_BY_CODE[code])throw new Error("Indicador fora do catálogo permitido.");
 const rawValue=record?.value;
 if(typeof rawValue==="string"&&rawValue.trim()==="")throw new Error("Valor vazio recebido da fonte; não pode ser convertido em zero.");
 if(rawValue!==null&&rawValue!==undefined&&typeof rawValue!=="string"&&typeof rawValue!=="number")throw new Error("Tipo de valor não suportado recebido da fonte.");
 const value=rawValue===null||rawValue===undefined?null:Number(rawValue);
 if(value!==null&&!Number.isFinite(value))throw new Error("Valor não numérico recebido da fonte.");
 return{regionId,countryCode:country.code,countryName:country.name,indicatorCode:code,referencePeriod:period,value,valueStatus:value===null?"not_available":"available",missingReason:value===null?"A fonte não forneceu valor para este período.":null,sourceRawJson:JSON.stringify(record)};
}
function stable(value){
 if(Array.isArray(value))return"["+value.map(stable).join(",")+"]";
 if(value&&typeof value==="object")return"{"+Object.keys(value).sort().map(k=>JSON.stringify(k)+":"+stable(value[k])).join(",")+"}";
 return JSON.stringify(value);
}
async function hash(value){
 const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(stable(value)));
 return Array.from(new Uint8Array(digest)).map(x=>x.toString(16).padStart(2,"0")).join("");
}
function apiUrl(region,page){
 const countries=region.countries.map(x=>x.code).join(";");
 const indicators=INDICATORS.map(x=>x.code).join(";");
 const u=new URL(SOURCE.apiBase+"/country/"+countries+"/indicator/"+indicators);
 u.searchParams.set("format","json");u.searchParams.set("per_page","1000");
 u.searchParams.set("page",String(page));u.searchParams.set("date","1960:"+new Date().getUTCFullYear());
 return u;
}
export function isRetryableHttpStatus(status){
 return status===429||(status>=500&&status<=599);
}
export function retryDelayMs(attempt,retryAfter){
 const numeric=Number(retryAfter);
 if(retryAfter!==null&&retryAfter!==undefined&&String(retryAfter).trim()!==""&&Number.isFinite(numeric)&&numeric>=0){
  return Math.min(2000,numeric*1000);
 }
 const date=retryAfter?Date.parse(retryAfter):NaN;
 if(Number.isFinite(date))return Math.max(0,Math.min(2000,date-Date.now()));
 return [250,750][attempt]??1000;
}
export async function fetchWithRetry(url,options={},fetcher=fetch,pause=(ms)=>new Promise(resolve=>setTimeout(resolve,ms))){
 let lastError=null;
 for(let attempt=0;attempt<3;attempt++){
  try{
   const response=await fetcher(url,options);
   if(!isRetryableHttpStatus(response.status)||attempt===2)return response;
   const delay=retryDelayMs(attempt,response.headers?.get?.("retry-after"));
   console.warn(JSON.stringify({event:"radar_source_http_retry",status:response.status,attempt:attempt+1,delayMs:delay}));
   await pause(delay);
  }catch(error){
   lastError=error;
   if(attempt===2)throw error;
   const delay=retryDelayMs(attempt,null);
   console.warn(JSON.stringify({event:"radar_source_network_retry",attempt:attempt+1,delayMs:delay,errorClass:error?.name||"Error"}));
   await pause(delay);
  }
 }
 if(lastError)throw lastError;
 throw new Error("A fonte não respondeu após as tentativas permitidas.");
}
export async function collectRegionsIndependently(regionIds,collector){
 const results=[];
 for(const regionId of regionIds){
  try{
   results.push(await collector(regionId));
  }catch(error){
   const message=error instanceof Error?error.message:"Falha não classificada.";
   console.error(JSON.stringify({event:"radar_region_unhandled_failure",regionId,message}));
   results.push({regionId,status:"failed",error:message});
  }
 }
 return results;
}
export function regionsForJob(job){
 if(job==="americas")return ["usa","brazil"];
 if(job==="asia"||job==="europe"||job==="usa"||job==="brazil")return [job];
 return [];
}
export async function fetchRecords(region,fetcher=fetch,pause=(ms)=>new Promise(resolve=>setTimeout(resolve,ms))){
 const records=[];let pages=1;let httpStatus=null;let etag=null;let lastModified=null;let sourceDataLastUpdated=null;
 try{
  for(let page=1;page<=pages;page++){
   const response=await fetchWithRetry(apiUrl(region,page),{headers:{Accept:"application/json"},cf:{cacheTtl:0}},fetcher,pause);
   httpStatus=response.status;etag=response.headers?.get?.("etag")??null;lastModified=response.headers?.get?.("last-modified")??null;
   if(!response.ok)throw new Error("World Bank API respondeu HTTP "+response.status+".");
   const payload=await response.json();
   if(!Array.isArray(payload)||!payload[0]||(payload[1]!==null&&payload[1]!==undefined&&!Array.isArray(payload[1])))throw new Error("Formato inesperado na resposta da API World Bank.");
   const reportedPages=Number(payload[0].pages||1);
   if(!Number.isInteger(reportedPages)||reportedPages<1||reportedPages>100)throw new Error("Paginação inválida ou excessiva retornada pela fonte.");
   pages=reportedPages;sourceDataLastUpdated=payload[0].lastupdated||sourceDataLastUpdated;records.push(...(Array.isArray(payload[1])?payload[1]:[]));
  }
  if(records.length===0)throw new Error("A fonte retornou zero registros para o escopo esperado.");
  return{records,httpStatus,etag,lastModified,sourceDataLastUpdated};
 }catch(error){
  const wrapped=new Error(error instanceof Error?error.message:"Falha não classificada na leitura da fonte.",{cause:error});
  wrapped.name=error instanceof Error?error.name:"Error";
  wrapped.httpStatus=httpStatus;wrapped.etag=etag;wrapped.lastModified=lastModified;wrapped.sourceDataLastUpdated=sourceDataLastUpdated;wrapped.rowsReceived=records.length;
  throw wrapped;
 }
}
export const MAX_ATOMIC_BATCH_STATEMENTS=2000;
export async function batchAtomically(db,statements){
 if(!Array.isArray(statements))throw new TypeError("A lista de instruções D1 precisa ser um array.");
 if(statements.length>MAX_ATOMIC_BATCH_STATEMENTS)throw new Error("Snapshot excede o limite conservador de "+MAX_ATOMIC_BATCH_STATEMENTS+" instruções atômicas; nenhuma gravação foi enviada.");
 if(statements.length===0)return[];
 return db.batch(statements);
}
async function getExisting(db,regionId){
 const r=await db.prepare("SELECT indicator_code,country_code,reference_period,payload_hash FROM observations_current WHERE region_id=?").bind(regionId).all();
 return r.results||[];
}
export async function collectRegion(db,regionId,scheduledFor=now(),fetcher=fetch,pause=(ms)=>new Promise(resolve=>setTimeout(resolve,ms))){
 const region=REGION_BY_ID[regionId];if(!region)throw new Error("Região desconhecida.");
 const runId=crypto.randomUUID();const started=now();
 await db.prepare("INSERT INTO source_runs(run_id,source_id,region_id,scheduled_for,started_at,status) VALUES(?,?,?,?,?,'running')").bind(runId,SOURCE.id,regionId,scheduledFor,started).run();
 let inserted=0,revised=0,unchanged=0,received=0,nulls=0,latestPeriod=null,httpStatus=null,etag=null,lastModified=null,sourceDataLastUpdated=null;
 try{
  const fetched=await fetchRecords(region,fetcher,pause);({httpStatus,etag,lastModified,sourceDataLastUpdated}=fetched);received=fetched.records.length;
  const prior=await getExisting(db,regionId);
  const oldHashes=new Map(prior.map(x=>[x.indicator_code+"|"+x.country_code+"|"+x.reference_period,x.payload_hash]));
  const stmts=[];
  for(const record of fetched.records){
   const code=record.countryiso3code||record.country?.id;const country=region.countries.find(x=>x.code===code);if(!country)continue;
   const row=normalizeObservation(record,regionId,country);const digest=await hash(record);
   const key=row.indicatorCode+"|"+row.countryCode+"|"+row.referencePeriod;
   const old=oldHashes.get(key);if(old===undefined)inserted++;else if(old!==digest)revised++;else unchanged++;
   if(row.value===null)nulls++;
   if(row.value!==null&&(!latestPeriod||Number(row.referencePeriod)>Number(latestPeriod)))latestPeriod=row.referencePeriod;
   stmts.push(db.prepare(
    "INSERT INTO observations_current(region_id,country_code,country_name,indicator_code,reference_period,value,value_status,missing_reason,payload_hash,source_raw_json,version,first_seen_at,last_seen_at,source_updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,1,?,?,?) "+
    "ON CONFLICT(indicator_code,country_code,reference_period) DO UPDATE SET region_id=excluded.region_id,country_name=excluded.country_name,value=excluded.value,value_status=excluded.value_status,missing_reason=excluded.missing_reason,version=CASE WHEN observations_current.payload_hash<>excluded.payload_hash THEN observations_current.version+1 ELSE observations_current.version END,payload_hash=excluded.payload_hash,source_raw_json=excluded.source_raw_json,last_seen_at=excluded.last_seen_at,source_updated_at=excluded.source_updated_at"
   ).bind(row.regionId,row.countryCode,row.countryName,row.indicatorCode,row.referencePeriod,row.value,row.valueStatus,row.missingReason,digest,row.sourceRawJson,started,started,sourceDataLastUpdated));
  }
  if(stmts.length===0)throw new Error("Nenhum registro da resposta corresponde à cobertura e ao catálogo permitidos.");
  const completedAt=now();
  const finalizeRun=db.prepare("UPDATE source_runs SET finished_at=?,status='success',http_status=?,rows_received=?,new_versions=?,revised_versions=?,unchanged_rows=?,null_rows=?,latest_reference_period=?,source_data_last_updated=?,response_etag=?,response_last_modified=? WHERE run_id=? AND status='running'").bind(completedAt,httpStatus,received,inserted,revised,unchanged,nulls,latestPeriod,sourceDataLastUpdated,etag,lastModified,runId);
  await batchAtomically(db,[...stmts,finalizeRun]);
  return{runId,regionId,status:"success",rowsReceived:received,newVersions:inserted,revisedVersions:revised,unchangedRows:unchanged,nullRows:nulls,latestReferencePeriod:latestPeriod};
 }catch(error){
  const message=error instanceof Error?error.message.slice(0,500):"Falha não classificada.";
  httpStatus=Number.isInteger(error?.httpStatus)?error.httpStatus:httpStatus;
  etag=error?.etag??etag;lastModified=error?.lastModified??lastModified;sourceDataLastUpdated=error?.sourceDataLastUpdated??sourceDataLastUpdated;
  received=Number.isInteger(error?.rowsReceived)?error.rowsReceived:received;
  const persisted=await db.prepare("SELECT status,rows_received,new_versions,revised_versions,unchanged_rows,null_rows,latest_reference_period FROM source_runs WHERE run_id=?").bind(runId).first();
  if(persisted?.status==="success"){
   return{runId,regionId,status:"success",rowsReceived:persisted.rows_received,newVersions:persisted.new_versions,revisedVersions:persisted.revised_versions,unchangedRows:persisted.unchanged_rows,nullRows:persisted.null_rows,latestReferencePeriod:persisted.latest_reference_period};
  }
  const status="failed";
  await db.prepare("UPDATE source_runs SET finished_at=?,status='failed',http_status=?,rows_received=?,new_versions=0,revised_versions=0,unchanged_rows=0,null_rows=0,latest_reference_period=NULL,source_data_last_updated=?,error_class=?,error_message=?,response_etag=?,response_last_modified=? WHERE run_id=? AND status='running'").bind(now(),httpStatus,received,sourceDataLastUpdated,error?.name||"Error",message,etag,lastModified,runId).run();
  console.error(JSON.stringify({event:"radar_collection_failed",regionId,runId,status,message}));
  return{runId,regionId,status,rowsReceived:received,newVersions:0,revisedVersions:0,error:message};
 }
}
async function getLatestRun(db,regionId){
 const run=await db.prepare("SELECT run_id,status,scheduled_for,started_at,finished_at,rows_received,new_versions,revised_versions,unchanged_rows,null_rows,latest_reference_period,source_data_last_updated,error_class,error_message FROM source_runs WHERE region_id=? ORDER BY started_at DESC LIMIT 1").bind(regionId).first();
 const ok=await db.prepare("SELECT finished_at FROM source_runs WHERE region_id=? AND status='success' ORDER BY finished_at DESC LIMIT 1").bind(regionId).first();
 return{...(run||{}),last_success_at:ok?.finished_at||null};
}
async function getRegionStatus(db,regionId){
 const [run,p]=await Promise.all([
  getLatestRun(db,regionId),
  db.prepare("SELECT MAX(reference_period) AS latest_reference_period FROM observations_current WHERE region_id=? AND value_status='available'").bind(regionId).first()
 ]);
 return{regionId,regionName:REGION_BY_ID[regionId].name,coverageNote:REGION_BY_ID[regionId].coverageNote,latestReferencePeriod:p?.latest_reference_period||null,latestRun:run.run_id?run:null,collectionFreshness:classifyFreshness(run)};
}
async function makeDailyReport(db){
 const generated=now();const reportDate=new Date(Date.now()-3*3600000).toISOString().slice(0,10);
 const regions=[];for(const r of REGIONS)regions.push(await getRegionStatus(db,r.id));
 const runs=regions.map(x=>x.latestRun).filter(Boolean);
 const totals=runs.reduce((a,r)=>{a.rowsReceived+=Number(r.rows_received||0);a.newVersions+=Number(r.new_versions||0);a.revisedVersions+=Number(r.revised_versions||0);a.failedRuns+=r.status==="failed"?1:0;a.partialRuns+=r.status==="partial"?1:0;return a;},{rowsReceived:0,newVersions:0,revisedVersions:0,failedRuns:0,partialRuns:0});
 const states=regions.map(x=>x.collectionFreshness.state);
 const status=states.includes("unavailable")?"unavailable":states.includes("delayed")?"delayed":"current";
 const report={reportDate,generatedAt:generated,timezone:"America/Sao_Paulo",source:SOURCE.id,overallCollectionStatus:status,totals,regions,interpretation:"Consolidação operacional das coletas e do último período de referência disponível. Não constitui previsão, avaliação causal ou recomendação financeira."};
 await db.prepare("INSERT INTO daily_reports(report_date,generated_at,overall_status,report_json,version) VALUES(?,?,?,?,1) ON CONFLICT(report_date) DO UPDATE SET version=CASE WHEN daily_reports.report_json<>excluded.report_json THEN daily_reports.version+1 ELSE daily_reports.version END,generated_at=excluded.generated_at,overall_status=excluded.overall_status,report_json=excluded.report_json").bind(reportDate,generated,status,JSON.stringify(report)).run();
 return report;
}
async function route(request,env){
 const u=new URL(request.url);const path=u.pathname;
 if(request.method==="OPTIONS")return new Response(null,{status:204,headers:CORS});
 if(request.method!=="GET")return json({error:"Método não permitido."},405,{Allow:"GET, OPTIONS"});
 if(path==="/health"){
  const r=await env.DB.prepare("SELECT 1 AS ok").first();
  return json({service:"radar-global-collector",database:r?.ok===1?"connected":"unavailable",source:SOURCE.id,readOnlyApi:true});
 }
 if(path==="/api/regions")return json({regions:REGIONS,indicators:INDICATORS,source:SOURCE});
 if(path==="/api/status"){
  const regions=[];for(const r of REGIONS)regions.push(await getRegionStatus(env.DB,r.id));
  return json({generatedAt:now(),source:SOURCE.id,freshnessMeaning:"Estado da coleta técnica; não representa atraso de publicação do indicador pela fonte.",regions},200,{"Cache-Control":"no-store"});
 }
 if(path==="/api/report/latest"){
  const report=await env.DB.prepare("SELECT report_json,version FROM daily_reports ORDER BY report_date DESC,generated_at DESC LIMIT 1").first();
  if(!report)return json({error:"Ainda não há consolidação diária registrada."},404);
  return json({...JSON.parse(report.report_json),reportVersion:report.version},200,{"Cache-Control":"no-store"});
 }
 if(path==="/api/report/versions"){
  const date=u.searchParams.get("date");
  if(!date||!/^\d{4}-\d{2}-\d{2}$/.test(date))return json({error:"Informe uma data válida no formato AAAA-MM-DD."},400);
  const rows=await env.DB.prepare("SELECT version,generated_at,overall_status,report_json FROM daily_report_versions WHERE report_date=? ORDER BY version DESC LIMIT 100").bind(date).all();
  return json({reportDate:date,count:rows.results?.length||0,versions:(rows.results||[]).map(row=>({version:row.version,generatedAt:row.generated_at,status:row.overall_status,totals:JSON.parse(row.report_json).totals}))},200,{"Cache-Control":"no-store"});
 }
 if(path==="/api/series"){
  const regionId=u.searchParams.get("region"),countryCode=u.searchParams.get("country"),indicatorCode=u.searchParams.get("indicator");
  if(!regionId||!REGION_BY_ID[regionId])return json({error:"Informe uma região válida."},400);
  if(countryCode&&!REGION_BY_ID[regionId].countries.some(x=>x.code===countryCode))return json({error:"País fora da amostra da região selecionada."},400);
  if(indicatorCode&&!INDICATOR_BY_CODE[indicatorCode])return json({error:"Indicador fora do catálogo."},400);
  let sql="SELECT region_id,country_code,country_name,indicator_code,reference_period,value,value_status,missing_reason,version,first_seen_at,last_seen_at,source_updated_at FROM observations_current WHERE region_id=?";
  const params=[regionId];if(countryCode){sql+=" AND country_code=?";params.push(countryCode);}if(indicatorCode){sql+=" AND indicator_code=?";params.push(indicatorCode);}
  sql+=" ORDER BY reference_period DESC,country_code,indicator_code LIMIT 1000";
  const rows=await env.DB.prepare(sql).bind(...params).all();
  return json({regionId,coverageNote:REGION_BY_ID[regionId].coverageNote,source:SOURCE,indicators:INDICATORS,count:rows.results?.length||0,observations:rows.results||[]},200,{"Cache-Control":"public, max-age=300"});
 }
 if(path==="/api/versions"){
  const regionId=u.searchParams.get("region"),countryCode=u.searchParams.get("country"),indicatorCode=u.searchParams.get("indicator");
  if(!regionId||!REGION_BY_ID[regionId])return json({error:"Informe uma região válida."},400);
  if(countryCode&&!REGION_BY_ID[regionId].countries.some(x=>x.code===countryCode))return json({error:"País fora da amostra da região selecionada."},400);
  if(indicatorCode&&!INDICATOR_BY_CODE[indicatorCode])return json({error:"Indicador fora do catálogo."},400);
  let sql="SELECT v.indicator_code,v.country_code,rc.country_name,v.reference_period,v.version,v.value,v.value_status,v.missing_reason,v.captured_at,v.payload_hash FROM observation_versions v JOIN region_countries rc ON rc.region_id=? AND rc.country_code=v.country_code WHERE 1=1";
  const params=[regionId];if(countryCode){sql+=" AND v.country_code=?";params.push(countryCode);}if(indicatorCode){sql+=" AND v.indicator_code=?";params.push(indicatorCode);}
  sql+=" ORDER BY v.captured_at DESC,v.country_code,v.indicator_code,v.reference_period DESC LIMIT 500";
  const rows=await env.DB.prepare(sql).bind(...params).all();
  return json({regionId,count:rows.results?.length||0,versions:rows.results||[],historyMeaning:"Cada linha é uma captura arquivada. A versão 1 é a primeira observação registrada; versões posteriores representam alterações detectadas no registro retornado pela fonte."},200,{"Cache-Control":"no-store"});
 }
 return json({error:"Endpoint não encontrado."},404);
}
export default{
 async fetch(request,env){
  try{return await route(request,env);}
  catch(error){console.error(JSON.stringify({event:"radar_api_error",path:new URL(request.url).pathname,message:error instanceof Error?error.message:String(error)}));return json({error:"Falha interna ao consultar os dados."},500);}
 },
 async scheduled(controller,env){
  const job=CRON_JOBS[controller.cron];const scheduled=Number.isFinite(controller.scheduledTime)?new Date(controller.scheduledTime).toISOString():now();
  if(!job){console.log(JSON.stringify({event:"radar_cron_unmapped",cron:controller.cron}));return;}
  try{
   if(job==="consolidate"){const report=await makeDailyReport(env.DB);console.log(JSON.stringify({event:"radar_daily_report_created",reportDate:report.reportDate,status:report.overallCollectionStatus}));return;}
   const regions=regionsForJob(job);
   const results=await collectRegionsIndependently(regions,async(regionId)=>{
    const result=await collectRegion(env.DB,regionId,scheduled);
    console.log(JSON.stringify({event:"radar_region_collected",...result}));
    return result;
   });
   const failures=results.filter(result=>result.status!=="success").map(result=>result.regionId+":"+result.status);
   if(failures.length)throw new Error("Uma ou mais regiões falharam; as demais tentativas foram executadas: "+failures.join(", "));
  }catch(error){console.error(JSON.stringify({event:"radar_scheduled_job_failed",cron:controller.cron,message:error instanceof Error?error.message:String(error)}));throw error;}
 }
};
