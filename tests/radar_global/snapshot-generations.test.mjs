import test from "node:test";
import assert from "node:assert/strict";
import { stageSnapshotRegion } from "../../services/radar-global-collector/src/snapshot-generations.mjs";

function makeDb() {
  const batches = [];
  const staged = [];
  const generation = { status: "staging" };
  const regionRun = { status: "staging", source_run_id: "source-run-1", expected_pairs: 2 };
  return {
    batches, staged, generation, regionRun,
    prepare(sql) {
      return {
        sql,
        bind(...values) {
          return {
            sql, values,
            first: async () => sql.includes("FROM snapshot_generations") ? { ...generation } : { ...regionRun },
            all: async () => ({ results: [] }),
            run: async () => {
              if (sql.includes("UPDATE snapshot_region_runs SET status='success'")) {
                Object.assign(regionRun, { status: "success", expected_rows: values[0], staged_rows: values[1], actual_pairs: values[2], content_hash: values[3] });
              }
              if (sql.includes("UPDATE snapshot_region_runs SET status='failed'")) {
                Object.assign(regionRun, { status: "failed", error_message: values[0] });
              }
              return { success: true, meta: { changes: 1 } };
            }
          };
        }
      };
    },
    async batch(statements) {
      batches.push(statements);
      for (const statement of statements) {
        if (statement.sql.startsWith("INSERT INTO snapshot_staging")) staged.push(statement.values);
      }
      return statements.map(() => ({ success: true, meta: { changes: 1 } }));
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
