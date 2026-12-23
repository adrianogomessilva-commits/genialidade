const MAX_BATCH_STATEMENTS = 500;
const now = () => new Date().toISOString();

function requireText(value, name) {
  if (typeof value !== "string" || value.trim() === "") {
    throw new TypeError(name + " precisa ser um texto não vazio.");
  }
  return value;
}

function canonicalRow(row) {
  return JSON.stringify([
    row.regionId, row.countryCode, row.countryName, row.indicatorCode,
    row.referencePeriod, row.value, row.valueStatus, row.missingReason ?? null,
    row.payloadHash, row.sourceRawJson, row.sourceUpdatedAt ?? null
  ]);
}

async function sha256(value) {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
}

function requireOneChange(result, message) {
  const changes = result?.meta?.changes ?? result?.meta?.rows_written ?? 0;
  if (changes !== 1) throw new Error(message);
}

function validateRow(row) {
  for (const field of ["regionId", "countryCode", "countryName", "indicatorCode", "referencePeriod", "payloadHash", "sourceRawJson"]) {
    requireText(row?.[field], "row." + field);
  }
  if (row.valueStatus === "available") {
    if (typeof row.value !== "number" || !Number.isFinite(row.value) || row.missingReason != null) {
      throw new TypeError("Observação disponível precisa ter valor numérico e missingReason nulo.");
    }
  } else if (row.valueStatus === "not_available") {
    if (row.value != null || typeof row.missingReason !== "string" || row.missingReason.trim() === "") {
      throw new TypeError("Observação indisponível precisa manter value nulo e justificar missingReason.");
    }
  } else {
    throw new TypeError("valueStatus precisa ser available ou not_available.");
  }
}

export async function createSnapshotGeneration(db, {
  generationId, cycleKey, expectedRegionIds, sourceRunIds, expectedPairsByRegion, createdAt = now()
}) {
  requireText(generationId, "generationId");
  requireText(cycleKey, "cycleKey");
  if (!Array.isArray(expectedRegionIds) || expectedRegionIds.length === 0 ||
      new Set(expectedRegionIds).size !== expectedRegionIds.length) {
    throw new TypeError("expectedRegionIds precisa conter regiões únicas.");
  }
  const statements = [
    db.prepare("INSERT INTO snapshot_generations(generation_id,cycle_key,status,expected_regions,created_at) VALUES(?,?,'staging',?,?)")
      .bind(generationId, cycleKey, expectedRegionIds.length, createdAt)
  ];
  for (const regionId of expectedRegionIds) {
    requireText(regionId, "regionId");
    const sourceRunId = requireText(sourceRunIds?.[regionId], "sourceRunIds." + regionId);
    const expectedPairs = expectedPairsByRegion?.[regionId];
    if (!Array.isArray(expectedPairs) || expectedPairs.length < 1) {
      throw new TypeError("expectedPairsByRegion." + regionId + " precisa ser uma lista não vazia de pares.");
    }
    const normalizedPairs = expectedPairs.map(pair => ({
      countryCode: requireText(pair?.countryCode, "expectedPair.countryCode"),
      indicatorCode: requireText(pair?.indicatorCode, "expectedPair.indicatorCode")
    }));
    const pairKeys = normalizedPairs.map(pair => pair.countryCode + "|" + pair.indicatorCode);
    if (new Set(pairKeys).size !== pairKeys.length) throw new Error("Manifesto contém pares país/indicador duplicados.");
    statements.push(
      db.prepare("INSERT INTO snapshot_region_runs(generation_id,region_id,source_run_id,status,expected_pairs) VALUES(?,?,?,'staging',?)")
        .bind(generationId, regionId, sourceRunId, normalizedPairs.length)
    );
    for (const pair of normalizedPairs) statements.push(
      db.prepare("INSERT INTO snapshot_expected_pairs(generation_id,region_id,country_code,indicator_code) VALUES(?,?,?,?)")
        .bind(generationId, regionId, pair.countryCode, pair.indicatorCode)
    );
  }
  await db.batch(statements);
  return { generationId, cycleKey, status: "staging", expectedRegions: expectedRegionIds.length };
}

export async function stageSnapshotRegion(db, {
  generationId, regionId, sourceRunId, rows, expectedRows, expectedPairs, completedAt = now()
}) {
  requireText(generationId, "generationId");
  requireText(regionId, "regionId");
  requireText(sourceRunId, "sourceRunId");
  if (!Array.isArray(rows) || rows.length === 0 || !Number.isInteger(expectedRows) || expectedRows < 1 || rows.length !== expectedRows) {
    throw new Error("Quantidade recebida não corresponde à quantidade esperada; região não pode ser concluída.");
  }
  if (!Number.isInteger(expectedPairs) || expectedPairs < 1) {
    throw new TypeError("expectedPairs precisa ser inteiro positivo.");
  }

  const generation = await db.prepare("SELECT status FROM snapshot_generations WHERE generation_id=?")
    .bind(generationId).first();
  const regionRun = await db.prepare(
    "SELECT status,source_run_id,expected_pairs,expected_rows,staged_rows,actual_pairs,content_hash FROM snapshot_region_runs WHERE generation_id=? AND region_id=?"
  ).bind(generationId, regionId).first();
  if (generation?.status !== "staging" || !regionRun) {
    throw new Error("Geração precisa estar em staging e a região precisa existir no manifesto.");
  }
  if (regionRun.source_run_id !== sourceRunId || regionRun.expected_pairs !== expectedPairs) {
    throw new Error("A execução ou a cobertura esperada não corresponde ao manifesto da geração.");
  }

  const expectedPairResult = await db.prepare(
    "SELECT country_code,indicator_code FROM snapshot_expected_pairs WHERE generation_id=? AND region_id=? ORDER BY country_code,indicator_code"
  ).bind(generationId, regionId).all();
  const expectedPairKeys = new Set((expectedPairResult.results || []).map(pair => pair.country_code + "|" + pair.indicator_code));
  if (expectedPairKeys.size !== expectedPairs) throw new Error("Manifesto de pares esperado ausente ou inconsistente.");

  const keys = new Set();
  const pairs = new Set();
  const orderedRows = [...rows].sort((a, b) => canonicalRow(a).localeCompare(canonicalRow(b)));
  for (const row of orderedRows) {
    validateRow(row);
    if (row.regionId !== regionId) throw new Error("A linha pertence a outra região.");
    const key = [row.countryCode, row.indicatorCode, row.referencePeriod].join("|");
    if (keys.has(key)) throw new Error("A região contém chave de observação duplicada.");
    keys.add(key);
    pairs.add([row.countryCode, row.indicatorCode].join("|"));
  }
  if (pairs.size !== expectedPairs || pairs.size !== expectedPairKeys.size ||
      [...pairs].some(pair => !expectedPairKeys.has(pair))) {
    throw new Error("Cobertura país/indicador diverge do conjunto exato definido no manifesto.");
  }

  const contentHash = await sha256(orderedRows.map(canonicalRow).join("\n"));
  const writerToken = crypto.randomUUID();
  const insert = row => db.prepare(
    "INSERT INTO snapshot_staging(generation_id,region_id,country_code,country_name,indicator_code,reference_period,value,value_status,missing_reason,payload_hash,source_raw_json,source_updated_at) SELECT ?,?,?,?,?,?,?,?,?,?,?,? WHERE EXISTS (SELECT 1 FROM snapshot_region_runs WHERE generation_id=? AND region_id=? AND status='writing' AND writer_token=?)"
  ).bind(generationId, row.regionId, row.countryCode, row.countryName, row.indicatorCode,
    row.referencePeriod, row.value, row.valueStatus, row.missingReason ?? null,
    row.payloadHash, row.sourceRawJson, row.sourceUpdatedAt ?? null,
    generationId, regionId, writerToken);

  const storedResult = await db.prepare(
    "SELECT region_id,country_code,country_name,indicator_code,reference_period,value,value_status,missing_reason,payload_hash,source_raw_json,source_updated_at FROM snapshot_staging WHERE generation_id=? AND region_id=? ORDER BY country_code,indicator_code,reference_period"
  ).bind(generationId, regionId).all();
  const storedRows = (storedResult.results || []).map(stored => ({
    regionId: stored.region_id,
    countryCode: stored.country_code,
    countryName: stored.country_name,
    indicatorCode: stored.indicator_code,
    referencePeriod: stored.reference_period,
    value: stored.value,
    valueStatus: stored.value_status,
    missingReason: stored.missing_reason,
    payloadHash: stored.payload_hash,
    sourceRawJson: stored.source_raw_json,
    sourceUpdatedAt: stored.source_updated_at
  }));
  const submittedByKey = new Map(orderedRows.map(row => [
    [row.countryCode, row.indicatorCode, row.referencePeriod].join("|"), row
  ]));
  const storedKeys = new Set();
  for (const stored of storedRows) {
    const key = [stored.countryCode, stored.indicatorCode, stored.referencePeriod].join("|");
    const submitted = submittedByKey.get(key);
    if (!submitted || canonicalRow(submitted) !== canonicalRow(stored)) {
      throw new Error("Conflito de staging: conteúdo persistido diverge da repetição solicitada; nenhuma linha foi sobrescrita.");
    }
    storedKeys.add(key);
  }

  if (regionRun.status === "success") {
    const identical = storedRows.length === orderedRows.length &&
      Number(regionRun.expected_rows) === expectedRows &&
      Number(regionRun.staged_rows) === expectedRows &&
      Number(regionRun.actual_pairs) === pairs.size &&
      regionRun.content_hash === contentHash;
    if (!identical) {
      throw new Error("Conflito de idempotência: região concluída não corresponde integralmente ao conteúdo reenviado.");
    }
    return {
      generationId, regionId, status: "success", stagedRows: orderedRows.length,
      actualPairs: pairs.size, contentHash, idempotent: true
    };
  }

  if (regionRun.status === "writing") {
    throw new Error("A região já possui um escritor em andamento; recuperação automática não é permitida.");
  }
  if (regionRun.status !== "staging" && regionRun.status !== "failed") {
    throw new Error("Estado regional não permite staging ou retomada segura.");
  }
  if (regionRun.status === "staging" && storedRows.length > 0) {
    throw new Error("Staging contém linhas sem uma tentativa failed registrada; intervenção auditada necessária.");
  }
  if (regionRun.status === "failed") {
    if (regionRun.content_hash !== contentHash) {
      throw new Error("Reprocessamento divergente: o hash da intenção original não corresponde ao novo conteúdo.");
    }
    if (regionRun.expected_rows != null && Number(regionRun.expected_rows) !== expectedRows) {
      throw new Error("Reprocessamento divergente: quantidade esperada difere da tentativa original.");
    }
  }

  const previousStatus = regionRun.status;
  const existingPairs = new Set(storedRows.map(row => row.countryCode + "|" + row.indicatorCode));
  const claimed = await db.prepare(
    "UPDATE snapshot_region_runs SET status='writing',writer_token=?,expected_rows=?,staged_rows=?,actual_pairs=?,content_hash=?,error_message=NULL WHERE generation_id=? AND region_id=? AND status=? AND source_run_id=? AND expected_pairs=? AND (writer_token IS NULL OR status='failed')"
  ).bind(writerToken, expectedRows, storedRows.length, existingPairs.size, contentHash,
    generationId, regionId, previousStatus, sourceRunId, expectedPairs).run();
  requireOneChange(claimed, "Outra execução assumiu a região ou o estado mudou; staging recusado pelo compare-and-swap.");

  const missingRows = orderedRows.filter(row =>
    !storedKeys.has([row.countryCode, row.indicatorCode, row.referencePeriod].join("|"))
  );
  try {
    for (let offset = 0; offset < missingRows.length; offset += MAX_BATCH_STATEMENTS) {
      const chunk = missingRows.slice(offset, offset + MAX_BATCH_STATEMENTS).map(insert);
      if (chunk.length) {
        const results = await db.batch(chunk);
        if (!Array.isArray(results) || results.length !== chunk.length ||
            results.some(result => (result?.meta?.changes ?? result?.meta?.rows_written ?? 0) !== 1)) {
          throw new Error("Escritor obsoleto ou fencing perdido: lote recusado; nenhuma retomada automática será presumida.");
        }
      }
    }
    const finalized = await db.prepare(
      "UPDATE snapshot_region_runs SET status='success',writer_token=NULL,expected_rows=?,staged_rows=?,actual_pairs=?,content_hash=?,completed_at=?,error_message=NULL WHERE generation_id=? AND region_id=? AND status='writing' AND writer_token=?"
    ).bind(expectedRows, orderedRows.length, pairs.size, contentHash, completedAt, generationId, regionId, writerToken).run();
    requireOneChange(finalized, "Finalização regional não foi confirmada; a região permanece não promovível.");
  } catch (error) {
    await db.prepare(
      "UPDATE snapshot_region_runs SET status='failed',writer_token=NULL,staged_rows=(SELECT COUNT(*) FROM snapshot_staging WHERE generation_id=? AND region_id=?),actual_pairs=(SELECT COUNT(DISTINCT country_code || '|' || indicator_code) FROM snapshot_staging WHERE generation_id=? AND region_id=?),error_message=?,completed_at=? WHERE generation_id=? AND region_id=? AND status='writing' AND writer_token=?"
    ).bind(generationId, regionId, generationId, regionId,
      String(error?.message || error).slice(0, 500), completedAt, generationId, regionId, writerToken).run();
    throw error;
  }
  return {
    generationId, regionId, status: "success", stagedRows: orderedRows.length,
    actualPairs: pairs.size, contentHash, idempotent: false,
    resumed: previousStatus === "failed"
  };
}

export async function recoverAbandonedSnapshotRegion(db, {
  generationId, regionId, expectedWriterToken, reason, recoveredAt = now()
}) {
  requireText(generationId, "generationId");
  requireText(regionId, "regionId");
  requireText(expectedWriterToken, "expectedWriterToken");
  requireText(reason, "reason");
  const recoveryId = crypto.randomUUID();
  const priorWriterTokenHash = await sha256(expectedWriterToken);
  const results = await db.batch([
    db.prepare(
      "UPDATE snapshot_region_runs SET status='failed',writer_token=NULL,last_recovery_id=?,error_message=?,completed_at=? WHERE generation_id=? AND region_id=? AND status='writing' AND writer_token=?"
    ).bind(recoveryId, reason.slice(0, 500), recoveredAt, generationId, regionId, expectedWriterToken),
    db.prepare(
      "INSERT INTO snapshot_recovery_history(recovery_id,generation_id,region_id,prior_writer_token_hash,reason,recovered_at) SELECT ?,?,?,?,?,? WHERE EXISTS (SELECT 1 FROM snapshot_region_runs WHERE generation_id=? AND region_id=? AND status='failed' AND last_recovery_id=?)"
    ).bind(recoveryId, generationId, regionId, priorWriterTokenHash, reason.slice(0, 500), recoveredAt,
      generationId, regionId, recoveryId)
  ]);
  if (!Array.isArray(results) || results.length !== 2 ||
      (results[0]?.meta?.changes ?? results[0]?.meta?.rows_written ?? 0) !== 1 ||
      (results[1]?.meta?.changes ?? results[1]?.meta?.rows_written ?? 0) !== 1) {
    throw new Error("Recuperação recusada ou inconclusiva: token/estado não corresponde; nenhuma recuperação deve ser presumida.");
  }
  return { generationId, regionId, status: "failed", recoveryId, recoveredAt, auditRecorded: true };
}

export async function validateSnapshotGeneration(db, generationId, validatedAt = now()) {
  requireText(generationId, "generationId");
  const generation = await db.prepare("SELECT expected_regions,status FROM snapshot_generations WHERE generation_id=?")
    .bind(generationId).first();
  if (!generation || generation.status !== "staging") {
    throw new Error("Somente uma geração existente em staging pode ser validada.");
  }
  const runsResult = await db.prepare(
    "SELECT region_id,status,expected_rows,staged_rows,expected_pairs,actual_pairs,content_hash FROM snapshot_region_runs WHERE generation_id=? ORDER BY region_id"
  ).bind(generationId).all();
  const runs = runsResult.results || [];
  const rowCounts = await db.prepare(
    "SELECT region_id,COUNT(*) AS staged_rows,COUNT(DISTINCT country_code || '|' || indicator_code) AS actual_pairs FROM snapshot_staging WHERE generation_id=? GROUP BY region_id"
  ).bind(generationId).all();
  const expectedPairsResult = await db.prepare(
    "SELECT region_id,country_code,indicator_code FROM snapshot_expected_pairs WHERE generation_id=? ORDER BY region_id,country_code,indicator_code"
  ).bind(generationId).all();
  const expectedPairsByRegion = new Map();
  for (const pair of expectedPairsResult.results || []) {
    const list = expectedPairsByRegion.get(pair.region_id) || [];
    list.push(pair.country_code + "|" + pair.indicator_code);
    expectedPairsByRegion.set(pair.region_id, list);
  }
  const countsByRegion = new Map((rowCounts.results || []).map(row => [row.region_id, row]));
  const storedRowsResult = await db.prepare(
    "SELECT region_id,country_code,country_name,indicator_code,reference_period,value,value_status,missing_reason,payload_hash,source_raw_json,source_updated_at FROM snapshot_staging WHERE generation_id=? ORDER BY region_id,country_code,indicator_code,reference_period"
  ).bind(generationId).all();
  const storedRowsByRegion = new Map();
  for (const stored of storedRowsResult.results || []) {
    const row = {
      regionId: stored.region_id, countryCode: stored.country_code, countryName: stored.country_name,
      indicatorCode: stored.indicator_code, referencePeriod: stored.reference_period,
      value: stored.value, valueStatus: stored.value_status, missingReason: stored.missing_reason,
      payloadHash: stored.payload_hash, sourceRawJson: stored.source_raw_json,
      sourceUpdatedAt: stored.source_updated_at
    };
    const list = storedRowsByRegion.get(row.regionId) || [];
    list.push(row);
    storedRowsByRegion.set(row.regionId, list);
  }
  const failures = [];
  if (runs.length !== generation.expected_regions) failures.push("Quantidade de regiões não corresponde ao manifesto.");
  for (const run of runs) {
    const actual = countsByRegion.get(run.region_id);
    if (run.status !== "success") failures.push(run.region_id + ": execução regional não concluída.");
    if (!Number.isInteger(run.expected_rows) || run.expected_rows !== run.staged_rows) failures.push(run.region_id + ": contagem esperada e staged divergem.");
    if (!actual || actual.staged_rows !== run.staged_rows) failures.push(run.region_id + ": contagem física do staging diverge.");
    const expectedPairKeys = expectedPairsByRegion.get(run.region_id) || [];
    const actualPairKeys = [...new Set((storedRowsByRegion.get(run.region_id) || []).map(row => row.countryCode + "|" + row.indicatorCode))].sort();
    const expectedPairKeysSorted = [...expectedPairKeys].sort();
    if (!actual || actual.actual_pairs !== run.expected_pairs || run.actual_pairs !== run.expected_pairs ||
        actualPairKeys.length !== expectedPairKeysSorted.length ||
        actualPairKeys.some((pair, index) => pair !== expectedPairKeysSorted[index])) {
      failures.push(run.region_id + ": conjunto físico de pares país/indicador diverge do manifesto.");
    }
    if (typeof run.content_hash !== "string" || !/^[a-f0-9]{64}$/.test(run.content_hash)) {
      failures.push(run.region_id + ": hash de conteúdo ausente ou inválido.");
    } else if (actual) {
      const physicalRows = (storedRowsByRegion.get(run.region_id) || []).sort((a, b) =>
        canonicalRow(a).localeCompare(canonicalRow(b))
      );
      const recomputedHash = await sha256(physicalRows.map(canonicalRow).join("\n"));
      if (recomputedHash !== run.content_hash) {
        failures.push(run.region_id + ": hash recalculado do staging físico diverge do hash registrado.");
      }
    }
  }
  const report = {
    generationId, expectedRegions: generation.expected_regions, completedRegions: runs.filter(run => run.status === "success").length,
    stagedRows: runs.reduce((sum, run) => sum + Number(run.staged_rows || 0), 0),
    failures
  };
  if (failures.length) {
    const failed = await db.prepare("UPDATE snapshot_generations SET status='failed',validation_report_json=?,failure_reason=?,failed_at=? WHERE generation_id=? AND status='staging'")
      .bind(JSON.stringify(report), failures.join(" ").slice(0, 1000), validatedAt, generationId).run();
    requireOneChange(failed, "Falha de validação não foi persistida no manifesto da geração.");
    return { ...report, status: "failed" };
  }
  const contentHash = await sha256(runs.map(run => run.region_id + ":" + run.content_hash).join("\n"));
  const validated = await db.prepare("UPDATE snapshot_generations SET status='validated',validated_at=?,content_hash=?,validation_report_json=?,failure_reason=NULL WHERE generation_id=? AND status='staging'")
    .bind(validatedAt, contentHash, JSON.stringify(report), generationId).run();
  requireOneChange(validated, "Validação concorrente: o manifesto deixou de estar em staging; não foi liberado para promoção.");
  return { ...report, status: "validated", contentHash };
}

export async function promoteSnapshotGeneration(db, {
  generationId, expectedActiveGenerationId = null, promotedAt = now()
}) {
  requireText(generationId, "generationId");
  const generation = await db.prepare("SELECT status FROM snapshot_generations WHERE generation_id=?")
    .bind(generationId).first();
  if (generation?.status !== "validated") throw new Error("Somente uma geração integralmente validada pode ser promovida.");
  const active = await db.prepare("SELECT generation_id FROM snapshot_active WHERE singleton_id=1").first();
  const currentId = active?.generation_id ?? null;
  if (currentId !== expectedActiveGenerationId) {
    throw new Error("Promoção recusada: a geração ativa mudou desde a validação do operador.");
  }
  const results = await db.batch([
    db.prepare(
      "UPDATE snapshot_active SET generation_id=?,updated_at=? WHERE singleton_id=1 AND generation_id IS ? AND EXISTS (SELECT 1 FROM snapshot_generations WHERE generation_id=? AND status='validated')"
    ).bind(generationId, promotedAt, expectedActiveGenerationId, generationId),
    db.prepare(
      "UPDATE snapshot_generations SET status='promoted',promoted_at=? WHERE generation_id=? AND status='validated' AND EXISTS (SELECT 1 FROM snapshot_active WHERE singleton_id=1 AND generation_id=?)"
    ).bind(promotedAt, generationId, generationId),
    db.prepare(
      "INSERT INTO snapshot_promotion_history(generation_id,previous_generation_id,promoted_at) SELECT ?,?,? WHERE EXISTS (SELECT 1 FROM snapshot_active WHERE singleton_id=1 AND generation_id=?)"
    ).bind(generationId, expectedActiveGenerationId, promotedAt, generationId)
  ]);
  if (!Array.isArray(results) || results.length !== 3) {
    throw new Error("Promoção inconclusiva: o D1 não retornou o resultado das três operações atômicas.");
  }
  const operationNames = ["ponteiro ativo", "estado da geração", "histórico de promoção"];
  for (let index = 0; index < operationNames.length; index++) {
    const changes = results[index]?.meta?.changes ?? results[index]?.meta?.rows_written ?? 0;
    if (changes !== 1) {
      throw new Error("Promoção inconclusiva: a operação de " + operationNames[index] +
        " não confirmou exatamente uma alteração; não declarar a geração como promovida.");
    }
  }
  return { generationId, previousGenerationId: expectedActiveGenerationId, status: "promoted", promotedAt };
}

export async function failSnapshotGeneration(db, generationId, reason, failedAt = now()) {
  requireText(generationId, "generationId");
  requireText(reason, "reason");
  const result = await db.prepare(
    "UPDATE snapshot_generations SET status='failed',failure_reason=?,failed_at=? WHERE generation_id=? AND status IN ('staging','validated')"
  ).bind(reason.slice(0, 1000), failedAt, generationId).run();
  requireOneChange(result, "A geração não pôde ser marcada como failed; verifique se já foi promovida ou encerrada.");
  return { generationId, status: "failed", changed: 1, failedAt };
}
