export const VALIDATION_DATABASE_NAME = "radar-global-validation";
export const PROTECTED_DATABASE_NAME = "radar-global-dev";
export const VALIDATION_WORKER_NAME = "radar-global-validation-worker";
export const PROTECTED_WORKER_NAME = "radar-global-collector-dev";

/**
 * Fail-closed verification of the remote test target.
 * This function only evaluates API metadata; it never performs database writes.
 */
export function inspectCloudflareIsolation({
  protectedDatabaseId,
  protectedDatabase,
  protectedWorkerName = PROTECTED_WORKER_NAME,
  validationDatabaseId,
  validationDatabase,
  validationWorkerName = VALIDATION_WORKER_NAME,
  workerSettings,
  schedules
} = {}) {
  const failures = [];
  const checks = {};

  const addFailure = (message) => failures.push(message);
  const isText = (value) => typeof value === "string" && value.trim().length > 0;
  const sameId = (left, right) =>
    isText(left) && isText(right) && left.toLowerCase() === right.toLowerCase();

  checks.protectedDatabaseIdProvided = isText(protectedDatabaseId);
  if (!checks.protectedDatabaseIdProvided) {
    addFailure("O identificador do D1 protegido não foi informado.");
  }

  const observedProtectedDatabaseId = protectedDatabase?.uuid ?? protectedDatabase?.id;
  checks.protectedDatabaseIdentityMatches =
    isText(observedProtectedDatabaseId) &&
    isText(protectedDatabaseId) &&
    sameId(observedProtectedDatabaseId, protectedDatabaseId);
  if (!checks.protectedDatabaseIdentityMatches) {
    addFailure("A identidade retornada pela Cloudflare não corresponde ao ID informado para o D1 protegido.");
  }

  checks.protectedDatabaseNameMatches =
    protectedDatabase?.name === PROTECTED_DATABASE_NAME;
  if (!checks.protectedDatabaseNameMatches) {
    addFailure("O D1 protegido não possui o nome exato esperado; isolamento não comprovado.");
  }

  checks.validationDatabaseIdProvided = isText(validationDatabaseId);
  if (!checks.validationDatabaseIdProvided) {
    addFailure("O identificador do D1 de validação não foi informado.");
  }

  checks.databaseIdsSeparated =
    checks.protectedDatabaseIdProvided &&
    checks.validationDatabaseIdProvided &&
    !sameId(protectedDatabaseId, validationDatabaseId);
  if (checks.protectedDatabaseIdProvided &&
      checks.validationDatabaseIdProvided &&
      !checks.databaseIdsSeparated) {
    addFailure("O D1 de validação é o mesmo banco protegido; gravações bloqueadas.");
  }

  const observedDatabaseId = validationDatabase?.uuid ?? validationDatabase?.id;
  checks.databaseIdentityMatches =
    isText(observedDatabaseId) &&
    isText(validationDatabaseId) &&
    sameId(observedDatabaseId, validationDatabaseId);
  if (!checks.databaseIdentityMatches) {
    addFailure("A identidade retornada pela Cloudflare não corresponde ao ID informado para o D1 de validação.");
  }

  checks.databaseNameMatches =
    validationDatabase?.name === VALIDATION_DATABASE_NAME;
  if (!checks.databaseNameMatches) {
    addFailure("O D1 remoto não possui o nome exato reservado para validação.");
  }

  checks.workerNameIsDedicated =
    validationWorkerName === VALIDATION_WORKER_NAME &&
    validationWorkerName !== protectedWorkerName;
  if (!checks.workerNameIsDedicated) {
    addFailure("O Worker de validação não é dedicado ou corresponde ao Worker protegido.");
  }

  const bindings = workerSettings?.bindings;
  checks.bindingsAreVerifiable = Array.isArray(bindings);
  if (!checks.bindingsAreVerifiable) {
    addFailure("A lista de bindings do Worker está ausente; isolamento não comprovado.");
  } else {
    const d1Bindings = bindings.filter((binding) => binding?.type === "d1");
    checks.hasExactlyOneD1Binding = d1Bindings.length === 1;
    if (!checks.hasExactlyOneD1Binding) {
      addFailure("O Worker de validação precisa possuir exatamente um binding D1.");
    }

    checks.hasOnlyExpectedBindings =
      bindings.length === 1 &&
      d1Bindings.length === 1 &&
      d1Bindings[0]?.name === "DB";
    if (!checks.hasOnlyExpectedBindings) {
      addFailure("O Worker de validação deve possuir somente o binding D1 DB, sem outros bindings de recursos.");
    }

    const databaseBinding = d1Bindings[0];
    checks.d1BindingTargetsValidationDatabase =
      d1Bindings.length === 1 &&
      databaseBinding?.name === "DB" &&
      sameId(databaseBinding?.database_id ?? databaseBinding?.id, validationDatabaseId);
    if (d1Bindings.length === 1 && !checks.d1BindingTargetsValidationDatabase) {
      addFailure("O binding DB não aponta exclusivamente para o D1 de validação esperado.");
    }

    const pointsToProtectedWorker = bindings.some((binding) =>
      binding?.type === "service" &&
      binding?.service === protectedWorkerName
    );
    checks.noServiceBindingToProtectedWorker = !pointsToProtectedWorker;
    if (pointsToProtectedWorker) {
      addFailure("O Worker de validação possui um service binding para o Worker protegido.");
    }
  }

  checks.schedulesAreVerifiable = Array.isArray(schedules);
  if (!checks.schedulesAreVerifiable) {
    addFailure("A lista de Cron schedules está ausente; ausência de agendamento não comprovada.");
  } else {
    checks.hasNoCronSchedules = schedules.length === 0;
    if (!checks.hasNoCronSchedules) {
      addFailure("O Worker de validação possui Cron schedules; testes remotos bloqueados.");
    }
  }

  return {
    passed: failures.length === 0,
    failures,
    checks
  };
}
