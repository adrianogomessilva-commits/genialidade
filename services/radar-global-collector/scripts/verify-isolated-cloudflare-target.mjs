import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import {
  inspectCloudflareIsolation,
  PROTECTED_DATABASE_NAME,
  PROTECTED_WORKER_NAME,
  VALIDATION_DATABASE_NAME,
  VALIDATION_WORKER_NAME
} from "../src/cloudflare-isolation.mjs";

function requiredEnv(name) {
  const value = process.env[name];
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error("Variável obrigatória ausente: " + name);
  }
  return value.trim();
}

async function cloudflareGet(accountId, apiToken, resourcePath) {
  const response = await fetch(
    "https://api.cloudflare.com/client/v4/accounts/" + accountId + resourcePath,
    {
      method: "GET",
      headers: {
        Authorization: "Bearer " + apiToken,
        Accept: "application/json"
      }
    }
  );

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new Error("A Cloudflare retornou uma resposta que não é JSON para " + resourcePath + ".");
  }

  if (!response.ok || payload?.success !== true || payload?.result == null) {
    const details = Array.isArray(payload?.errors)
      ? payload.errors.map((error) => error.message).filter(Boolean).join("; ")
      : "";
    throw new Error(
      "Falha na consulta GET " + resourcePath +
      " (HTTP " + response.status + "). " + details
    );
  }
  return payload.result;
}

async function main() {
  const accountId = requiredEnv("CLOUDFLARE_ACCOUNT_ID");
  const apiToken = requiredEnv("CLOUDFLARE_API_TOKEN");
  const protectedDatabaseId = requiredEnv("RADAR_GLOBAL_PROTECTED_D1_ID");
  const validationDatabaseId = requiredEnv("RADAR_GLOBAL_VALIDATION_D1_ID");

  if (!/^[a-f0-9]{32}$/i.test(accountId)) {
    throw new Error("CLOUDFLARE_ACCOUNT_ID precisa ser um identificador de conta de 32 caracteres hexadecimais.");
  }
  if (protectedDatabaseId.toLowerCase() === validationDatabaseId.toLowerCase()) {
    throw new Error("Bloqueio imediato: o D1 de validação não pode ser o D1 protegido.");
  }

  const [protectedDatabase, validationDatabase, workerSettings, scheduleMetadata] = await Promise.all([
    cloudflareGet(
      accountId,
      apiToken,
      "/d1/database/" + encodeURIComponent(protectedDatabaseId)
    ),
    cloudflareGet(
      accountId,
      apiToken,
      "/d1/database/" + encodeURIComponent(validationDatabaseId)
    ),
    cloudflareGet(
      accountId,
      apiToken,
      "/workers/scripts/" + encodeURIComponent(VALIDATION_WORKER_NAME) + "/settings"
    ),
    cloudflareGet(
      accountId,
      apiToken,
      "/workers/scripts/" + encodeURIComponent(VALIDATION_WORKER_NAME) + "/schedules"
    )
  ]);

  const report = inspectCloudflareIsolation({
    protectedDatabaseId,
    protectedDatabase,
    protectedWorkerName: PROTECTED_WORKER_NAME,
    validationDatabaseId,
    validationDatabase,
    validationWorkerName: VALIDATION_WORKER_NAME,
    workerSettings,
    schedules: scheduleMetadata?.schedules
  });

  const output = {
    result: report.passed ? "PASS" : "BLOCKED",
    mode: "read-only-preflight",
    writesPerformed: false,
    protectedWorker: PROTECTED_WORKER_NAME,
    validationWorker: VALIDATION_WORKER_NAME,
    protectedDatabase: {
      id: protectedDatabase?.uuid ?? null,
      name: protectedDatabase?.name ?? null,
      expectedName: PROTECTED_DATABASE_NAME
    },
    validationDatabase: {
      id: validationDatabase?.uuid ?? null,
      name: validationDatabase?.name ?? null,
      expectedName: VALIDATION_DATABASE_NAME
    },
    checks: report.checks,
    failures: report.failures
  };

  console.log(JSON.stringify(output, null, 2));
  if (!report.passed) process.exitCode = 1;
}

const invokedPath = process.argv[1] ? resolve(process.argv[1]) : "";
if (invokedPath === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error("Preflight de isolamento bloqueado: " + error.message);
    process.exitCode = 1;
  });
}
