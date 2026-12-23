import test from "node:test";
import assert from "node:assert/strict";
import {classifyFreshness,normalizeObservation,fetchWithRetry,fetchRecords,batchAtomically,MAX_ATOMIC_BATCH_STATEMENTS,collectRegion,isRetryableHttpStatus,retryDelayMs,regionsForJob,collectRegionsIndependently} from "../../services/radar-global-collector/src/index.mjs";
import {REGIONS,INDICATORS,CRON_JOBS} from "../../services/radar-global-collector/src/catalog.mjs";
test("recent successful collection is current",()=>{const r=classifyFreshness({status:"success",last_success_at:"2026-12-21T00:00:00.000Z"},Date.parse("2026-12-21T19:00:00.000Z"));assert.equal(r.state,"current");});
test("failed latest run with previous success is delayed",()=>{const r=classifyFreshness({status:"failed",last_success_at:"2026-12-21T00:00:00.000Z"},Date.parse("2026-12-21T19:00:00.000Z"));assert.equal(r.state,"delayed");});
test("old success is unavailable",()=>{const r=classifyFreshness({status:"success",last_success_at:"2026-12-17T00:00:00.000Z"},Date.parse("2026-12-21T19:00:00.000Z"));assert.equal(r.state,"unavailable");});
test("no collection is not treated as zero",()=>assert.equal(classifyFreshness(null).state,"unavailable"));
test("normalizes annual numeric source value",()=>{const r=normalizeObservation({date:"2024",value:2.4,indicator:{id:"NY.GDP.MKTP.KD.ZG"}},"brazil",{code:"BRA",name:"Brasil"});assert.equal(r.value,2.4);assert.equal(r.valueStatus,"available");});
test("keeps source null as unavailable, not zero",()=>{const r=normalizeObservation({date:"2024",value:null,indicator:{id:"FP.CPI.TOTL.ZG"}},"brazil",{code:"BRA",name:"Brasil"});assert.equal(r.value,null);assert.equal(r.valueStatus,"not_available");assert.ok(r.missingReason);});
test("rejects an empty source value instead of converting it to zero",()=>{
 assert.throws(()=>normalizeObservation({date:"2024",value:"",indicator:{id:"NY.GDP.MKTP.KD.ZG"}},"brazil",{code:"BRA",name:"Brasil"}),/Valor vazio/);
 assert.throws(()=>normalizeObservation({date:"2024",value:"   ",indicator:{id:"NY.GDP.MKTP.KD.ZG"}},"brazil",{code:"BRA",name:"Brasil"}),/Valor vazio/);
});
test("rejects unsupported source value types instead of coercing them",()=>{
 assert.throws(()=>normalizeObservation({date:"2024",value:true,indicator:{id:"NY.GDP.MKTP.KD.ZG"}},"brazil",{code:"BRA",name:"Brasil"}),/Tipo de valor/);
});

test("rejects indicator outside source catalog",()=>assert.throws(()=>normalizeObservation({date:"2024",value:1,indicator:{id:"UNKNOWN"}},"brazil",{code:"BRA",name:"Brasil"})));
test("regional coverage is explicit and uses annual series",()=>{assert.deepEqual(REGIONS.map(x=>x.id),["asia","europe","usa","brazil"]);assert.equal(INDICATORS.length,3);assert.ok(INDICATORS.every(x=>x.frequency==="annual"));assert.deepEqual(Object.keys(CRON_JOBS).sort(),["0 6 * * *","0 10 * * *","0 14 * * *","0 18 * * *","0 22 * * *"].sort());assert.deepEqual(Object.values(CRON_JOBS).sort(),["asia","europe","usa","brazil","consolidate"].sort());});

test("rejects malformed reference periods",()=>{assert.throws(()=>normalizeObservation({date:"20XX",value:1,indicator:{id:"NY.GDP.MKTP.KD.ZG"}},"brazil",{code:"BRA",name:"Brasil"}));});

test("retries a temporary HTTP 503 and accepts a successful response",async()=>{
 let attempts=0;const pauses=[];
 const response=await fetchWithRetry("https://source.invalid/data",{},async()=>{
  attempts++;
  return attempts===1?{status:503,headers:{get:()=>null}}:{status:200,headers:{get:()=>null}};
 },async(ms)=>pauses.push(ms));
 assert.equal(response.status,200);
 assert.equal(attempts,2);
 assert.deepEqual(pauses,[250]);
});
test("does not retry permanent HTTP 404",async()=>{
 let attempts=0;
 const response=await fetchWithRetry("https://source.invalid/data",{},async()=>{
  attempts++;return{status:404,headers:{get:()=>null}};
 },async()=>{throw new Error("No retry expected");});
 assert.equal(response.status,404);
 assert.equal(attempts,1);
});
test("retries network failures and then succeeds",async()=>{
 let attempts=0;const pauses=[];
 const response=await fetchWithRetry("https://source.invalid/data",{},async()=>{
  attempts++;if(attempts===1)throw new TypeError("network failure");
  return{status:200,headers:{get:()=>null}};
 },async(ms)=>pauses.push(ms));
 assert.equal(response.status,200);
 assert.equal(attempts,2);
 assert.deepEqual(pauses,[250]);
});
test("retries HTTP 429 and respects a bounded Retry-After",async()=>{
 let attempts=0;const pauses=[];
 const response=await fetchWithRetry("https://source.invalid/data",{},async()=>{
  attempts++;return attempts===1
   ?{status:429,headers:{get:()=> "0.5"}}
   :{status:200,headers:{get:()=>null}};
 },async(ms)=>pauses.push(ms));
 assert.equal(response.status,200);
 assert.deepEqual(pauses,[500]);
});
test("limits HTTP retries to three attempts",async()=>{
 let attempts=0;
 const response=await fetchWithRetry("https://source.invalid/data",{},async()=>{
  attempts++;return{status:503,headers:{get:()=>null}};
 },async()=>{});
 assert.equal(response.status,503);
 assert.equal(attempts,3);
});
test("continues to define both Americas independently",()=>{
 assert.deepEqual(regionsForJob("americas"),["usa","brazil"]);
 assert.deepEqual(regionsForJob("asia"),["asia"]);
 assert.deepEqual(regionsForJob("europe"),["europe"]);
 assert.deepEqual(regionsForJob("consolidate"),[]);
});
test("retries only rate limiting and server-side failures",()=>{
 assert.equal(isRetryableHttpStatus(429),true);
 assert.equal(isRetryableHttpStatus(503),true);
 assert.equal(isRetryableHttpStatus(404),false);
 assert.equal(isRetryableHttpStatus(400),false);
 assert.equal(retryDelayMs(0,"0.5"),500);
});

test("attempts Brazil even when the United States collection throws",async()=>{
 const attempted=[];
 const results=await collectRegionsIndependently(["usa","brazil"],async(regionId)=>{
  attempted.push(regionId);
  if(regionId==="usa")throw new Error("synthetic database failure");
  return{regionId,status:"success"};
 });
 assert.deepEqual(attempted,["usa","brazil"]);
 assert.deepEqual(results.map(x=>x.status),["failed","success"]);
});
test("retains independent region errors without losing successful results",async()=>{
 const results=await collectRegionsIndependently(["usa","brazil"],async(regionId)=>{
  if(regionId==="usa")return{regionId,status:"failed"};
  return{regionId,status:"success"};
 });
 assert.deepEqual(results,[{regionId:"usa",status:"failed"},{regionId:"brazil",status:"success"}]);
});

test("maps the five active UTC schedules to independent region jobs",()=>{
 assert.equal(CRON_JOBS["0 6 * * *"],"asia");
 assert.equal(CRON_JOBS["0 10 * * *"],"europe");
 assert.equal(CRON_JOBS["0 14 * * *"],"usa");
 assert.equal(CRON_JOBS["0 18 * * *"],"brazil");
 assert.equal(CRON_JOBS["0 22 * * *"],"consolidate");
 assert.deepEqual(regionsForJob(CRON_JOBS["0 14 * * *"]),["usa"]);
 assert.deepEqual(regionsForJob(CRON_JOBS["0 18 * * *"]),["brazil"]);
});
test("preserves HTTP status and response metadata when a source request fails",async()=>{
 const response={
  status:502,ok:false,
  headers:{get:(name)=>name==="etag"?"synthetic-etag":name==="last-modified"?"Mon, 21 Dec 2026 00:00:00 GMT":null}
 };
 await assert.rejects(
  fetchRecords(REGIONS[0],async()=>response),
  error=>error.httpStatus===502&&error.etag==="synthetic-etag"&&error.lastModified==="Mon, 21 Dec 2026 00:00:00 GMT"
 );
});
test("preserves successful HTTP status when source returns no records for the requested scope",async()=>{
 const response={
  status:200,ok:true,
  headers:{get:()=>null},
  json:async()=>[{pages:1,lastupdated:"2026-12-01"},[]]
 };
 await assert.rejects(
  fetchRecords(REGIONS[0],async()=>response),
  error=>error.httpStatus===200&&error.message.includes("zero registros")
 );
});

test("persists exhausted HTTP 502 as a failed run without touching current observations",async()=>{
 const db=makeD1Mock();
 let attempts=0;
 const pauses=[];
 const result=await collectRegion(db,"asia","2026-12-22T06:00:00.000Z",async()=>{
  attempts++;
  return{
   status:502,ok:false,
   headers:{get:(name)=>name==="etag"?"synthetic-etag":name==="last-modified"?"Mon, 21 Dec 2026 00:00:00 GMT":null}
  };
 },async ms=>pauses.push(ms));
 assert.equal(attempts,3);
 assert.deepEqual(pauses,[250,750]);
 assert.equal(result.status,"failed");
 assert.equal(result.rowsReceived,0);
 assert.equal(result.newVersions,0);
 assert.equal(result.revisedVersions,0);
 assert.equal(db.sourceRuns.length,1);
 assert.equal(db.sourceRuns[0].status,"failed");
 assert.equal(db.sourceRuns[0].http_status,502);
 assert.equal(db.sourceRuns[0].rows_received,0);
 assert.equal(db.sourceRuns[0].new_versions,0);
 assert.equal(db.sourceRuns[0].revised_versions,0);
 assert.equal(db.sourceRuns[0].error_class,"Error");
 assert.match(db.sourceRuns[0].error_message,/HTTP 502/);
 assert.equal(db.observations.length,0);
 assert.equal(db.batches.length,0);
 assert.ok(db.calls.some(call=>call.sql.includes("status='failed'")));
 assert.ok(!db.calls.some(call=>call.sql.includes("observations_current")));
});

test("preserves the failed HTTP run when a later synthetic collection succeeds",async()=>{
 const db=makeD1Mock();
 let failedAttempts=0;
 const pauses=[];
 const failed=await collectRegion(db,"asia","2026-12-22T06:00:00.000Z",async()=>{
  failedAttempts++;
  return{status:502,ok:false,headers:{get:()=>null}};
 },async ms=>pauses.push(ms));
 const succeeded=await collectRegion(db,"asia","2026-12-22T10:00:00.000Z",async()=>syntheticWdiResponse());
 assert.equal(failedAttempts,3);
 assert.equal(failed.status,"failed");
 assert.equal(succeeded.status,"success");
 assert.equal(db.sourceRuns.length,2);
 assert.equal(db.sourceRuns[0].status,"failed");
 assert.equal(db.sourceRuns[0].http_status,502);
 assert.match(db.sourceRuns[0].error_message,/HTTP 502/);
 assert.equal(db.sourceRuns[1].status,"success");
 assert.equal(db.batches.length,1);
 assert.equal(db.observations.length,1);
});

function makeD1Mock({failBatch=false}={}){
 const batches=[];
 const calls=[];
 const sourceRuns=[];
 const observations=[];
 return {
  batches,calls,sourceRuns,observations,
  prepare(sql){
   return{
    bind(...values){
     return{
      sql,values,
      run:async()=>{
       calls.push({kind:"run",sql,values});
       if(sql.startsWith("INSERT INTO source_runs")){
        sourceRuns.push({run_id:values[0],status:"running",http_status:null,rows_received:0,new_versions:0,revised_versions:0,unchanged_rows:0,null_rows:0});
       }else if(sql.includes("UPDATE source_runs SET finished_at=?")&&sql.includes("status='failed'")){
        const run=sourceRuns.find(x=>x.run_id===values[8]);
        if(run)Object.assign(run,{status:"failed",http_status:values[1],rows_received:values[2],new_versions:0,revised_versions:0,unchanged_rows:0,null_rows:0,error_class:values[4],error_message:values[5]});
       }else if(sql.includes("observations_current")){
        observations.push({sql,values});
       }
       return{success:true,meta:{changes:1}};
      },
      all:async()=>({results:[]}),
      first:async()=>{
       const run=sourceRuns.find(x=>x.run_id===values[0]);
       return run?{...run}:{status:"running"};
      }
     };
    }
   };
  },
  batch:async(statements)=>{
   batches.push(statements);
   if(failBatch)throw new Error("synthetic batch failure");
   for(const statement of statements){
    if(statement.sql.includes("INSERT INTO observations_current"))observations.push({sql:statement.sql,values:statement.values});
    if(statement.sql.includes("status='success'")){
     const run=sourceRuns.find(x=>x.run_id===statement.values[11]);
     if(run)Object.assign(run,{status:"success",http_status:statement.values[1],rows_received:statement.values[2],new_versions:statement.values[3],revised_versions:statement.values[4],unchanged_rows:statement.values[5],null_rows:statement.values[6]});
    }
   }
   return statements.map(()=>({success:true}));
  }
 };
}
function syntheticWdiResponse(){
 return{
  status:200,ok:true,
  headers:{get:()=>null},
  json:async()=>[{pages:1,lastupdated:"2026-12-01"},[{
   date:"2024",value:"2.4",countryiso3code:"CHN",
   indicator:{id:"NY.GDP.MKTP.KD.ZG"}
  }]]
 };
}
test("regional observations and success marker share one atomic D1 batch",async()=>{
 const db=makeD1Mock();
 const result=await collectRegion(db,"asia","2026-12-22T06:00:00.000Z",async()=>syntheticWdiResponse());
 assert.equal(result.status,"success");
 assert.equal(db.batches.length,1);
 assert.equal(db.batches[0].length,2);
 assert.match(db.batches[0][0].sql,/INSERT INTO observations_current/);
 assert.match(db.batches[0][1].sql,/UPDATE source_runs SET finished_at=.*status='success'/);
});
test("failed regional batch records failure with zero committed observation counters",async()=>{
 const db=makeD1Mock({failBatch:true});
 const result=await collectRegion(db,"asia","2026-12-22T06:00:00.000Z",async()=>syntheticWdiResponse());
 assert.equal(result.status,"failed");
 assert.equal(result.newVersions,0);
 assert.equal(result.revisedVersions,0);
 assert.equal(db.batches.length,1);
 assert.equal(db.batches[0].length,2);
 assert.ok(db.calls.some(call=>call.sql.includes("status='failed'")));
});
test("atomic batch rejects an oversized snapshot before sending any D1 write",async()=>{
 let calls=0;
 const db={batch:async()=>{calls++;return[];}};
 const statements=Array.from({length:MAX_ATOMIC_BATCH_STATEMENTS+1},()=>({}));
 await assert.rejects(batchAtomically(db,statements),/limite conservador/);
 assert.equal(calls,0);
});


test("does not commit partial pages when a later page exhausts HTTP 502",async()=>{
 const db=makeD1Mock();
 let requests=0;
 const pauses=[];
 const result=await collectRegion(db,"asia","2026-12-22T06:00:00.000Z",async()=>{
  requests++;
  if(requests===1){
   return{
    status:200,ok:true,
    headers:{get:()=>null},
    json:async()=>[{pages:2,lastupdated:"2026-12-01"},[{
     date:"2024",value:"2.4",countryiso3code:"CHN",
     indicator:{id:"NY.GDP.MKTP.KD.ZG"}
    }]]
   };
  }
  return{status:502,ok:false,headers:{get:()=>null}};
 },async ms=>pauses.push(ms));
 assert.equal(requests,4);
 assert.deepEqual(pauses,[250,750]);
 assert.equal(result.status,"failed");
 assert.equal(result.rowsReceived,1);
 assert.equal(db.sourceRuns.length,1);
 assert.equal(db.sourceRuns[0].status,"failed");
 assert.equal(db.sourceRuns[0].http_status,502);
 assert.equal(db.sourceRuns[0].rows_received,1);
 assert.equal(db.observations.length,0);
 assert.equal(db.batches.length,0);
});
