import test from "node:test";
import assert from "node:assert/strict";
import {classifyFreshness,normalizeObservation} from "../../services/radar-global-collector/src/index.mjs";
import {REGIONS,INDICATORS,CRON_JOBS} from "../../services/radar-global-collector/src/catalog.mjs";
test("recent successful collection is current",()=>{const r=classifyFreshness({status:"success",last_success_at:"2026-12-21T00:00:00.000Z"},Date.parse("2026-12-21T19:00:00.000Z"));assert.equal(r.state,"current");});
test("failed latest run with previous success is delayed",()=>{const r=classifyFreshness({status:"failed",last_success_at:"2026-12-21T00:00:00.000Z"},Date.parse("2026-12-21T19:00:00.000Z"));assert.equal(r.state,"delayed");});
test("old success is unavailable",()=>{const r=classifyFreshness({status:"success",last_success_at:"2026-12-17T00:00:00.000Z"},Date.parse("2026-12-21T19:00:00.000Z"));assert.equal(r.state,"unavailable");});
test("no collection is not treated as zero",()=>assert.equal(classifyFreshness(null).state,"unavailable"));
test("normalizes annual numeric source value",()=>{const r=normalizeObservation({date:"2024",value:2.4,indicator:{id:"NY.GDP.MKTP.KD.ZG"}},"brazil",{code:"BRA",name:"Brasil"});assert.equal(r.value,2.4);assert.equal(r.valueStatus,"available");});
test("keeps source null as unavailable, not zero",()=>{const r=normalizeObservation({date:"2024",value:null,indicator:{id:"FP.CPI.TOTL.ZG"}},"brazil",{code:"BRA",name:"Brasil"});assert.equal(r.value,null);assert.equal(r.valueStatus,"not_available");assert.ok(r.missingReason);});
test("rejects indicator outside source catalog",()=>assert.throws(()=>normalizeObservation({date:"2024",value:1,indicator:{id:"UNKNOWN"}},"brazil",{code:"BRA",name:"Brasil"})));
test("regional coverage is explicit and uses annual series",()=>{assert.deepEqual(REGIONS.map(x=>x.id),["asia","europe","usa","brazil"]);assert.equal(INDICATORS.length,3);assert.ok(INDICATORS.every(x=>x.frequency==="annual"));assert.deepEqual(Object.values(CRON_JOBS).sort(),["americas","consolidate","europe","asia"].sort());});

test("rejects malformed reference periods",()=>{assert.throws(()=>normalizeObservation({date:"20XX",value:1,indicator:{id:"NY.GDP.MKTP.KD.ZG"}},"brazil",{code:"BRA",name:"Brasil"}));});
