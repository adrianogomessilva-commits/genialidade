import test from "node:test";
import assert from "node:assert/strict";
import {
  inspectCloudflareIsolation,
  PROTECTED_DATABASE_NAME,
  PROTECTED_WORKER_NAME,
  VALIDATION_DATABASE_NAME,
  VALIDATION_WORKER_NAME
} from "../../services/radar-global-collector/src/cloudflare-isolation.mjs";

function validProfile(overrides = {}) {
  return {
    protectedDatabaseId: "11111111-1111-4111-8111-111111111111",
    protectedDatabase: {
      uuid: "11111111-1111-4111-8111-111111111111",
      name: PROTECTED_DATABASE_NAME
    },
    protectedWorkerName: PROTECTED_WORKER_NAME,
    validationDatabaseId: "22222222-2222-4222-8222-222222222222",
    validationDatabase: {
      uuid: "22222222-2222-4222-8222-222222222222",
      name: VALIDATION_DATABASE_NAME
    },
    validationWorkerName: VALIDATION_WORKER_NAME,
    workerSettings: {
      bindings: [
        {
          type: "d1",
          name: "DB",
          database_id: "22222222-2222-4222-8222-222222222222"
        }
      ]
    },
    schedules: [],
    ...overrides
  };
}

test("accepts only a dedicated Worker bound to the isolated D1 with no Cron", () => {
  const report = inspectCloudflareIsolation(validProfile());
  assert.equal(report.passed, true);
  assert.deepEqual(report.failures, []);
});

test("blocks a wrong protected D1 ID even when the supplied IDs appear different", () => {
  const report = inspectCloudflareIsolation(validProfile({
    protectedDatabaseId: "33333333-3333-4333-8333-333333333333"
  }));
  assert.equal(report.passed, false);
  assert.equal(report.checks.protectedDatabaseIdentityMatches, false);
  assert.ok(report.failures.some((failure) => failure.includes("D1 protegido")));
});

test("blocks an unexpected protected D1 name", () => {
  const report = inspectCloudflareIsolation(validProfile({
    protectedDatabase: {
      uuid: "11111111-1111-4111-8111-111111111111",
      name: "unexpected-database"
    }
  }));
  assert.equal(report.passed, false);
  assert.equal(report.checks.protectedDatabaseNameMatches, false);
});

test("blocks reuse of the protected D1 even if its name is disguised", () => {
  const id = "11111111-1111-4111-8111-111111111111";
  const report = inspectCloudflareIsolation(validProfile({
    validationDatabaseId: id,
    validationDatabase: { uuid: id, name: VALIDATION_DATABASE_NAME },
    workerSettings: {
      bindings: [{ type: "d1", name: "DB", database_id: id }]
    }
  }));
  assert.equal(report.passed, false);
  assert.ok(report.failures.some((failure) => failure.includes("mesmo banco protegido")));
});

test("fails closed when validation database identity or expected name does not match", () => {
  const wrongId = inspectCloudflareIsolation(validProfile({
    validationDatabase: {
      uuid: "33333333-3333-4333-8333-333333333333",
      name: VALIDATION_DATABASE_NAME
    }
  }));
  const wrongName = inspectCloudflareIsolation(validProfile({
    validationDatabase: {
      uuid: "22222222-2222-4222-8222-222222222222",
      name: "radar-global-dev"
    }
  }));
  assert.equal(wrongId.passed, false);
  assert.equal(wrongName.passed, false);
});

test("fails closed when protected D1 metadata is missing", () => {
  const report = inspectCloudflareIsolation(validProfile({
    protectedDatabase: undefined
  }));
  assert.equal(report.passed, false);
  assert.equal(report.checks.protectedDatabaseIdentityMatches, false);
  assert.equal(report.checks.protectedDatabaseNameMatches, false);
});

test("blocks use of the collection Worker as the test Worker", () => {
  const report = inspectCloudflareIsolation(validProfile({
    validationWorkerName: PROTECTED_WORKER_NAME
  }));
  assert.equal(report.passed, false);
  assert.ok(report.failures.some((failure) => failure.includes("Worker de validação")));
});

test("blocks a D1 binding that points to any database other than the validation D1", () => {
  const report = inspectCloudflareIsolation(validProfile({
    workerSettings: {
      bindings: [{
        type: "d1",
        name: "DB",
        database_id: "11111111-1111-4111-8111-111111111111"
      }]
    }
  }));
  assert.equal(report.passed, false);
  assert.ok(report.failures.some((failure) => failure.includes("binding DB")));
});

test("blocks extra D1 bindings and service bindings to the protected Worker", () => {
  const report = inspectCloudflareIsolation(validProfile({
    workerSettings: {
      bindings: [
        {
          type: "d1",
          name: "DB",
          database_id: "22222222-2222-4222-8222-222222222222"
        },
        {
          type: "d1",
          name: "PROTECTED",
          database_id: "11111111-1111-4111-8111-111111111111"
        },
        {
          type: "service",
          name: "COLLECTOR",
          service: PROTECTED_WORKER_NAME
        }
      ]
    }
  }));
  assert.equal(report.passed, false);
  assert.ok(report.failures.some((failure) => failure.includes("exatamente um binding D1")));
  assert.ok(report.failures.some((failure) => failure.includes("service binding")));
});

test("blocks unrelated resource bindings even when the D1 binding is isolated", () => {
  const report = inspectCloudflareIsolation(validProfile({
    workerSettings: {
      bindings: [
        {
          type: "d1",
          name: "DB",
          database_id: "22222222-2222-4222-8222-222222222222"
        },
        {
          type: "kv_namespace",
          name: "OTHER_RESOURCE",
          namespace_id: "test-namespace"
        }
      ]
    }
  }));
  assert.equal(report.passed, false);
  assert.ok(report.failures.some((failure) => failure.includes("somente o binding D1 DB")));
});

test("blocks any Cron schedule on the validation Worker", () => {
  const report = inspectCloudflareIsolation(validProfile({
    schedules: [{ cron: "0 * * * *" }]
  }));
  assert.equal(report.passed, false);
  assert.ok(report.failures.some((failure) => failure.includes("Cron schedules")));
});

test("fails closed when binding or schedule metadata is missing", () => {
  const missingBindings = inspectCloudflareIsolation(validProfile({
    workerSettings: {}
  }));
  const missingSchedules = inspectCloudflareIsolation(validProfile({
    schedules: undefined
  }));
  assert.equal(missingBindings.passed, false);
  assert.equal(missingSchedules.passed, false);
});
