import test from "node:test";
import assert from "node:assert/strict";
import {classifyFreshness,normalizeObservation,fetchWithRetry,fetchRecords,isRetryableHttpStatus,retryDelayMs,regionsForJob,collectRegionsIndependently} from "../../services/radar-global-collector/src/index.mjs";
import {REGIONS,INDICATORS,CRON_JOBS} from "../../services/radar-global-collector/src/catalog.mjs";
test("recent successful collection is current",()=>{const r=classifyFreshness({status:"success",last_success_at:"2026-12-21T00:00:00.000Z"},Date.parse("2026-12-21T19:00:00.000Z"));assert.equal(r.state,"current");});
test("failed latest run with previous success is delayed",()=>{const r=classifyFreshness({status:"failed",last_success_at:"2026-12-21T00:00:00.000Z"},Date.parse("2026-12-21T19:00:00.000Z"));assert.equal(r.state,"delayed");});
test("old success is unavailable",()=>{const r=classifyFreshness({status:"success",last_success_at:"2026-12-17T00:00:00.000Z"},Date.parse("2026-12-21T19:00:00.000Z"));assert.equal(r.state,"unavailable");});
test("no collection is not treated as zero",()=>assert.equal(classifyFreshness(null).state,"unavailable"));
test("normalizes annual numeric source value",()=>{const r=normalizeObservation({date:"2024",value:2.4,indicator:{id:"NY.GDP.MKTP.KD.ZG"}},"brazil",{code:"BRA",name:"Brasil"});assert.equal(r.value,2.4);assert.equal(r.valueStatus,"available");});
test("keeps source null as unavailable, not zero",()=>{const r=normalizeObservation({date:"2024",value:null,indicator:{id:"FP.CPI.TOTL.ZG"}},"brazil",{code:"BRA",name:"Brasil"});assert.equal(r.value,null);assert.equal(r.valueStatus,"not_available");assert.ok(r.missingReason);});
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
