import test from "node:test";
import assert from "node:assert/strict";
import { stageSnapshotRegion, recoverAbandonedSnapshotRegion } from "../../services/radar-global-collector/src/snapshot-generations.mjs";

function makeDb({ failBatchNumber = null, expireWriterAfterBatch = null } = {}) {
  const batches = [];
  const staged = [];
  const generation = { status: "staging" };
  const regionRun = {
    status: "staging", source_run_id: "source-run-1", expected_pairs: 2,
    expected_rows: null, staged_rows: 0, actual_pairs: 0, content_hash: null, writer_token: null
  };
  const expectedPairRows = [
    { country_code: "BRA", indicator_code: "NY.GDP.MKTP.KD.ZG" },
    { country_code: "BRA", indicator_code: "FP.CPI.TOTL.ZG" }
  ];
  return {
    batches, staged, generation, regionRun, expectedPairRows,
    prepare(sql) {
      return {
        sql,
        bind(...values) {
          return {
            sql, values,
            first: async () => sql.includes("FROM snapshot_generations") ? { ...generation } : { ...regionRun },
            all: async () => {
              if (sql.includes("snapshot_expected_pairs")) return { results: expectedPairRows };
              if (sql.includes("FROM snapshot_staging")) {
                return { results: staged.map(values => ({
                  region_id: values[1], country_code: values[2], country_name: values[3],
                  indicator_code: values[4], reference_period: values[5], value: values[6],
                  value_status: values[7], missing_reason: values[8], payload_hash: values[9],
                  source_raw_json: values[10], source_updated_at: values[11]
                })) };
              }
              return { results: [] };
            },
            run: async () => {
              if (sql.includes("SET status='writing'")) {
                const expectedStatus = values[7];
                if (regionRun.status !== expectedStatus) return { success: true, meta: { changes: 0 } };
                Object.assign(regionRun, {
                  status: "writing", writer_token: values[0], expected_rows: values[1],
                  staged_rows: values[2], actual_pairs: values[3], content_hash: values[4],
                  error_message: null
                });
              }
              if (sql.includes("UPDATE snapshot_region_runs SET status='success'")) {
                if (regionRun.writer_token !== values[7]) return { success: true, meta: { changes: 0 } };
                Object.assign(regionRun, {
                  status: "success", writer_token: null, expected_rows: values[0], staged_rows: values[1],
                  actual_pairs: values[2], content_hash: values[3]
                });
              }
              if (sql.includes("UPDATE snapshot_region_runs SET status='failed'")) {
                if (regionRun.writer_token !== values[8]) return { success: true, meta: { changes: 0 } };
                Object.assign(regionRun, { status: "failed", writer_token: null, error_message: values[4] });
              }
              return { success: true, meta: { changes: 1 } };
            }
          };
        }
      };
    },
    async batch(statements) {
      batches.push(statements);
      if (failBatchNumber === batches.length) throw new Error("falha sintética entre lotes");
      const results = statements.map(statement => {
        if (statement.sql.startsWith("INSERT INTO snapshot_staging")) {
          const token = statement.values[14];
          if (regionRun.status !== "writing" || regionRun.writer_token !== token) {
            return { success: true, meta: { changes: 0 } };
          }
          staged.push(statement.values);
          return { success: true, meta: { changes: 1 } };
        }
        return { success: true, meta: { changes: 1 } };
      });
      if (expireWriterAfterBatch === batches.length) regionRun.writer_token = "newer-writer-token";
      return results;
    }
  };
}
function rows(countPerPair = 300) {
  const result = [];
  for (const indicatorCode of ["NY.GDP.MKTP.KD.ZG", "FP.CPI.TOTL.ZG"]) {
    for (let i = 0; i < countPerPair; i++) {
      result.push({
        regionId: "brazil", countryCode: "BRA", countryName: "Brasil",
        indicatorCode, referencePeriod: String(1700 + i),
        value: i, valueStatus: "available", missingReason: null,
        payloadHash: "hash-" + indicatorCode + "-" + i,
        sourceRawJson: JSON.stringify({ value: i }), sourceUpdatedAt: null
      });
    }
  }
  return result;
}

test("stages rows in bounded batches without writing current observations", async () => {
  const db = makeDb();
  const result = await stageSnapshotRegion(db, {
    generationId: "generation-1", regionId: "brazil", sourceRunId: "source-run-1",
    rows: rows(), expectedRows: 600, expectedPairs: 2
  });
  assert.equal(result.status, "success");
  assert.equal(result.stagedRows, 600);
  assert.equal(result.actualPairs, 2);
  assert.deepEqual(db.batches.map(batch => batch.length), [500, 100]);
  assert.equal(db.staged.length, 600);
  assert.equal(db.regionRun.status, "success");
  assert.ok(db.batches.flat().every(statement => !statement.sql.includes("observations_current")));
});

test("rejects a same-sized but incorrect country/indicator pair set", async () => {
  const db = makeDb();
  db.expectedPairRows[1] = { country_code: "BRA", indicator_code: "WRONG.INDICATOR" };
  await assert.rejects(stageSnapshotRegion(db, {
    generationId: "generation-1", regionId: "brazil", sourceRunId: "source-run-1",
    rows: rows(1), expectedRows: 2, expectedPairs: 2
  }), /conjunto exato definido no manifesto/);
  assert.equal(db.batches.length, 0);
  assert.equal(db.staged.length, 0);
});

test("refuses an incomplete page set before writing staging rows", async () => {
  const db = makeDb();
  await assert.rejects(stageSnapshotRegion(db, {
    generationId: "generation-1", regionId: "brazil", sourceRunId: "source-run-1",
    rows: rows(1), expectedRows: 3, expectedPairs: 2
  }), /Quantidade recebida/);
  assert.equal(db.batches.length, 0);
  assert.equal(db.staged.length, 0);
  assert.equal(db.regionRun.status, "staging");
});

test("refuses duplicate observation keys before any staging write", async () => {
  const db = makeDb();
  const duplicate = rows(1);
  duplicate.push({ ...duplicate[0] });
  await assert.rejects(stageSnapshotRegion(db, {
    generationId: "generation-1", regionId: "brazil", sourceRunId: "source-run-1",
    rows: duplicate, expectedRows: 3, expectedPairs: 2
  }), /chave de observação duplicada/);
  assert.equal(db.batches.length, 0);
});

test("preserves null source values with an explicit missing reason", async () => {
  const db = makeDb();
  const unavailable = rows(1);
  unavailable[0] = {
    ...unavailable[0], value: null, valueStatus: "not_available",
    missingReason: "A fonte não forneceu valor."
  };
  const result = await stageSnapshotRegion(db, {
    generationId: "generation-1", regionId: "brazil", sourceRunId: "source-run-1",
    rows: unavailable, expectedRows: 2, expectedPairs: 2
  });
  assert.equal(result.status, "success");
  assert.equal(db.staged.length, 2);
});



test("recognizes an identical completed replay without writing duplicate rows", async () => {
  const db = makeDb();
  const input = rows(1);
  const first = await stageSnapshotRegion(db, {
    generationId: "generation-1", regionId: "brazil", sourceRunId: "source-run-1",
    rows: input, expectedRows: 2, expectedPairs: 2
  });
  const batchCount = db.batches.length;
  const replay = await stageSnapshotRegion(db, {
    generationId: "generation-1", regionId: "brazil", sourceRunId: "source-run-1",
    rows: [...input].reverse(), expectedRows: 2, expectedPairs: 2
  });
  assert.equal(first.idempotent, false);
  assert.equal(replay.idempotent, true);
  assert.equal(replay.status, "success");
  assert.equal(db.batches.length, batchCount);
  assert.equal(db.staged.length, 2);
});

test("rejects a divergent replay after a successful staging without overwriting rows", async () => {
  const db = makeDb();
  await stageSnapshotRegion(db, {
    generationId: "generation-1", regionId: "brazil", sourceRunId: "source-run-1",
    rows: rows(1), expectedRows: 2, expectedPairs: 2
  });
  const stagedBefore = db.staged.length;
  const changed = rows(1);
  changed[0] = { ...changed[0], value: 999, sourceRawJson: JSON.stringify({ value: 999 }) };
  await assert.rejects(stageSnapshotRegion(db, {
    generationId: "generation-1", regionId: "brazil", sourceRunId: "source-run-1",
    rows: changed, expectedRows: 2, expectedPairs: 2
  }), /Conflito de staging|Conflito de idempotência/);
  assert.equal(db.staged.length, stagedBefore);
  assert.equal(db.regionRun.status, "success");
});

test("resumes a failed partial batch only when persisted rows match the original intent", async () => {
  const db = makeDb({ failBatchNumber: 2 });
  const input = rows(300);
  const args = {
    generationId: "generation-1", regionId: "brazil", sourceRunId: "source-run-1",
    rows: input, expectedRows: 600, expectedPairs: 2
  };
  await assert.rejects(stageSnapshotRegion(db, args), /falha sintética entre lotes/);
  assert.equal(db.regionRun.status, "failed");
  assert.equal(db.staged.length, 500);
  const resumed = await stageSnapshotRegion(db, args);
  assert.equal(resumed.status, "success");
  assert.equal(resumed.resumed, true);
  assert.equal(db.staged.length, 600);
  assert.equal(db.regionRun.status, "success");
  assert.equal(db.batches.at(-1).length, 100);
});

test("rejects changed intent after a partial failure before adding more rows", async () => {
  const db = makeDb({ failBatchNumber: 2 });
  const input = rows(300);
  const args = {
    generationId: "generation-1", regionId: "brazil", sourceRunId: "source-run-1",
    rows: input, expectedRows: 600, expectedPairs: 2
  };
  await assert.rejects(stageSnapshotRegion(db, args), /falha sintética entre lotes/);
  const batchCount = db.batches.length;
  const changed = rows(300);
  changed[changed.length - 1] = {
    ...changed[changed.length - 1], value: 12345,
    sourceRawJson: JSON.stringify({ value: 12345 })
  };
  await assert.rejects(stageSnapshotRegion(db, { ...args, rows: changed }), /Reprocessamento divergente|Conflito de staging/);
  assert.equal(db.batches.length, batchCount);
  assert.equal(db.staged.length, 500);
  assert.equal(db.regionRun.status, "failed");
});


test("fences an obsolete writer after a newer attempt takes ownership", async () => {
  const db = makeDb({ expireWriterAfterBatch: 1 });
  await assert.rejects(stageSnapshotRegion(db, {
    generationId: "generation-1", regionId: "brazil", sourceRunId: "source-run-1",
    rows: rows(300), expectedRows: 600, expectedPairs: 2
  }), /Escritor obsoleto ou fencing perdido/);
  assert.equal(db.staged.length, 500);
  assert.equal(db.batches.length, 2);
  assert.equal(db.regionRun.status, "writing");
  assert.equal(db.regionRun.writer_token, "newer-writer-token");
});

test("refuses a second writer while the region is already claimed", async () => {
  const db = makeDb();
  db.regionRun.status = "writing";
  await assert.rejects(stageSnapshotRegion(db, {
    generationId: "generation-1", regionId: "brazil", sourceRunId: "source-run-1",
    rows: rows(1), expectedRows: 2, expectedPairs: 2
  }), /escritor em andamento/);
  assert.equal(db.batches.length, 0);
  assert.equal(db.staged.length, 0);
});

test("validates every declared region and persists the generation hash", async () => {
  const generation = { status: "staging", expected_regions: 1 };
  const storedRows = [
    {
      region_id: "brazil", country_code: "BRA", country_name: "Brasil",
      indicator_code: "GDP", reference_period: "2025",
      value: 3.5, value_status: "available", missing_reason: null,
      payload_hash: "payload-hash", source_raw_json: JSON.stringify({ value: 3.5 }), source_updated_at: null
    },
    {
      region_id: "brazil", country_code: "BRA", country_name: "Brasil",
      indicator_code: "CPI", reference_period: "2025",
      value: 4.1, value_status: "available", missing_reason: null,
      payload_hash: "payload-hash-2", source_raw_json: JSON.stringify({ value: 4.1 }), source_updated_at: null
    }
  ];
  const canonical = row => JSON.stringify([
    row.region_id, row.country_code, row.country_name, row.indicator_code,
    row.reference_period, row.value, row.value_status, row.missing_reason,
    row.payload_hash, row.source_raw_json, row.source_updated_at
  ]);
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(
    storedRows.map(canonical).sort().join("\n")
  ));
  const physicalHash = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
  const run = {
    region_id: "brazil", status: "success", expected_rows: 2, staged_rows: 2,
    expected_pairs: 2, actual_pairs: 2, content_hash: physicalHash
  };
  const db = {
    prepare(sql) {
      return {
        bind() {
          return {
            first: async () => ({ ...generation }),
            all: async () => sql.includes("snapshot_region_runs")
              ? { results: [{ ...run }] }
              : sql.includes("snapshot_expected_pairs")
                ? { results: [
                    { region_id: "brazil", country_code: "BRA", indicator_code: "GDP" },
                    { region_id: "brazil", country_code: "BRA", indicator_code: "CPI" }
                  ] }
                : sql.includes("country_name")
                  ? { results: storedRows.map(row => ({ ...row })) }
                  : { results: [{ region_id: "brazil", staged_rows: 2, actual_pairs: 2 }] },
            run: async () => {
              Object.assign(generation, { status: "validated" });
              return { meta: { changes: 1 } };
            }
          };
        }
      };
    }
  };
  const { validateSnapshotGeneration } = await import("../../services/radar-global-collector/src/snapshot-generations.mjs");
  const result = await validateSnapshotGeneration(db, "generation-1", "2026-12-22T12:00:00Z");
  assert.equal(result.status, "validated");
  assert.equal(result.completedRegions, 1);
  assert.equal(result.stagedRows, 2);
  assert.match(result.contentHash, /^[a-f0-9]{64}$/);
  assert.equal(generation.status, "validated");
});

test("marks an incomplete generation failed instead of validating it", async () => {
  const generation = { status: "staging", expected_regions: 1 };
  const db = {
    prepare(sql) {
      return {
        bind() {
          return {
            first: async () => ({ ...generation }),
            all: async () => sql.includes("snapshot_region_runs")
              ? { results: [{ region_id: "brazil", status: "failed", expected_rows: null, staged_rows: 0, expected_pairs: 2, actual_pairs: 0, content_hash: null }] }
              : { results: [] },
            run: async () => {
              Object.assign(generation, { status: "failed" });
              return { meta: { changes: 1 } };
            }
          };
        }
      };
    }
  };
  const { validateSnapshotGeneration } = await import("../../services/radar-global-collector/src/snapshot-generations.mjs");
  const result = await validateSnapshotGeneration(db, "generation-1", "2026-12-22T12:00:00Z");
  assert.equal(result.status, "failed");
  assert.ok(result.failures.length > 0);
  assert.equal(generation.status, "failed");
});

test("promotes only validated generations with compare-and-swap and audit history", async () => {
  const generation = { status: "validated" };
  const active = { generation_id: "generation-old" };
  let history = null;
  const db = {
    prepare(sql) {
      return {
        first: async () => ({ ...active }),
        bind(...values) {
          return {
            first: async () => sql.includes("snapshot_generations") ? { ...generation } : { ...active },
            run: async () => ({ meta: { changes: 1 } }),
            sql, values
          };
        }
      };
    },
    async batch(statements) {
      assert.equal(statements.length, 3);
      active.generation_id = statements[0].values[0];
      generation.status = "promoted";
      history = statements[2].values;
      return [{ meta: { changes: 1 } }, { meta: { changes: 1 } }, { meta: { changes: 1 } }];
    }
  };
  const { promoteSnapshotGeneration } = await import("../../services/radar-global-collector/src/snapshot-generations.mjs");
  const result = await promoteSnapshotGeneration(db, {
    generationId: "generation-new", expectedActiveGenerationId: "generation-old",
    promotedAt: "2026-12-22T12:00:00Z"
  });
  assert.equal(result.status, "promoted");
  assert.equal(result.previousGenerationId, "generation-old");
  assert.equal(active.generation_id, "generation-new");
  assert.equal(generation.status, "promoted");
  assert.deepEqual(history, ["generation-new", "generation-old", "2026-12-22T12:00:00Z", "generation-new"]);
});

test("refuses promotion when the active generation changed after validation", async () => {
  let batches = 0;
  const db = {
    prepare(sql) {
      return {
        first: async () => ({ generation_id: "generation-newer" }),
        bind() {
          return {
            first: async () => ({ status: "validated" })
          };
        }
      };
    },
    async batch() { batches++; return [{ meta: { changes: 1 } }]; }
  };
  const { promoteSnapshotGeneration } = await import("../../services/radar-global-collector/src/snapshot-generations.mjs");
  await assert.rejects(promoteSnapshotGeneration(db, {
    generationId: "generation-candidate", expectedActiveGenerationId: "generation-old"
  }), /Promoção recusada/);
  assert.equal(batches, 0);
});


test("does not report promotion success when audit history is not confirmed", async () => {
  const db = {
    prepare(sql) {
      return {
        first: async () => sql.includes("snapshot_active") ? { generation_id: null } : null,
        bind() {
          return {
            first: async () => sql.includes("snapshot_generations")
              ? { status: "validated" }
              : { generation_id: null }
          };
        }
      };
    },
    async batch() {
      return [
        { meta: { changes: 1 } },
        { meta: { changes: 1 } },
        { meta: { changes: 0 } }
      ];
    }
  };
  const { promoteSnapshotGeneration } = await import("../../services/radar-global-collector/src/snapshot-generations.mjs");
  await assert.rejects(promoteSnapshotGeneration(db, {
    generationId: "generation-candidate",
    expectedActiveGenerationId: null,
    promotedAt: "2026-12-22T12:00:00Z"
  }), /histórico de promoção/);
});


test("rejects staging rows whose persisted content no longer matches the regional hash", async () => {
  const generation = { status: "staging", expected_regions: 1 };
  const run = {
    region_id: "brazil", status: "success", expected_rows: 1, staged_rows: 1,
    expected_pairs: 1, actual_pairs: 1, content_hash: "a".repeat(64)
  };
  const stored = {
    region_id: "brazil", country_code: "BRA", country_name: "Brasil",
    indicator_code: "GDP", reference_period: "2025",
    value: 999, value_status: "available", missing_reason: null,
    payload_hash: "tampered", source_raw_json: JSON.stringify({ value: 999 }), source_updated_at: null
  };
  const db = {
    prepare(sql) {
      return {
        bind() {
          return {
            first: async () => ({ ...generation }),
            all: async () => sql.includes("snapshot_region_runs")
              ? { results: [{ ...run }] }
              : sql.includes("snapshot_expected_pairs")
                ? { results: [{ region_id: "brazil", country_code: "BRA", indicator_code: "GDP" }] }
                : sql.includes("country_name")
                  ? { results: [{ ...stored }] }
                  : { results: [{ region_id: "brazil", staged_rows: 1, actual_pairs: 1 }] },
            run: async () => {
              Object.assign(generation, { status: "failed" });
              return { meta: { changes: 1 } };
            }
          };
        }
      };
    }
  };
  const { validateSnapshotGeneration } = await import("../../services/radar-global-collector/src/snapshot-generations.mjs");
  const result = await validateSnapshotGeneration(db, "generation-1", "2026-12-22T12:00:00Z");
  assert.equal(result.status, "failed");
  assert.ok(result.failures.some(message => message.includes("hash recalculado do staging físico diverge")));
  assert.equal(generation.status, "failed");
});


test("recovers an abandoned writer with compare-and-swap and durable audit", async () => {
  const region = { status: "writing", writer_token: "old-writer-token", last_recovery_id: null };
  const audit = [];
  const db = {
    prepare(sql) {
      return { sql, bind(...values) { return { sql, values }; } };
    },
    async batch(statements) {
      const update = statements[0];
      if (region.status !== "writing" || region.writer_token !== update.values[5]) {
        return [{ meta: { changes: 0 } }, { meta: { changes: 0 } }];
      }
      Object.assign(region, {
        status: "failed", writer_token: null, last_recovery_id: update.values[0]
      });
      const insert = statements[1];
      if (region.last_recovery_id !== insert.values[8]) {
        return [{ meta: { changes: 1 } }, { meta: { changes: 0 } }];
      }
      audit.push(insert.values);
      return [{ meta: { changes: 1 } }, { meta: { changes: 1 } }];
    }
  };
  const result = await recoverAbandonedSnapshotRegion(db, {
    generationId: "generation-1", regionId: "brazil",
    expectedWriterToken: "old-writer-token", reason: "processo abandonado confirmado",
    recoveredAt: "2026-12-23T04:00:00Z"
  });
  assert.equal(result.status, "failed");
  assert.equal(result.auditRecorded, true);
  assert.equal(region.status, "failed");
  assert.equal(region.writer_token, null);
  assert.equal(audit.length, 1);
  assert.notEqual(audit[0][3], "old-writer-token");
});

test("refuses abandoned-writer recovery when the expected token is stale", async () => {
  const region = { status: "writing", writer_token: "new-writer-token", last_recovery_id: null };
  let auditRows = 0;
  const db = {
    prepare(sql) { return { sql, bind(...values) { return { sql, values }; } }; },
    async batch(statements) {
      if (region.status !== "writing" || region.writer_token !== statements[0].values[5]) {
        return [{ meta: { changes: 0 } }, { meta: { changes: 0 } }];
      }
      auditRows++;
      return [{ meta: { changes: 1 } }, { meta: { changes: 1 } }];
    }
  };
  await assert.rejects(recoverAbandonedSnapshotRegion(db, {
    generationId: "generation-1", regionId: "brazil",
    expectedWriterToken: "old-writer-token", reason: "token obsoleto"
  }), /Recuperação recusada ou inconclusiva/);
  assert.equal(region.writer_token, "new-writer-token");
  assert.equal(auditRows, 0);
});

