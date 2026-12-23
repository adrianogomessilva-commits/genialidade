-- Isolated staging for a complete, generation-scoped snapshot.
-- This migration is a repository artifact only; it has NOT been applied to any D1 database.
CREATE TABLE IF NOT EXISTS snapshot_generations (
  generation_id TEXT PRIMARY KEY,
  cycle_key TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL CHECK(status IN ('staging','validated','promoted','failed')),
  expected_regions INTEGER NOT NULL CHECK(expected_regions > 0),
  created_at TEXT NOT NULL,
  validated_at TEXT,
  promoted_at TEXT,
  validation_report_json TEXT,
  failure_reason TEXT,
  content_hash TEXT,
  failed_at TEXT
);

CREATE TABLE IF NOT EXISTS snapshot_region_runs (
  generation_id TEXT NOT NULL,
  region_id TEXT NOT NULL,
  source_run_id TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('staging','writing','success','failed')),
  expected_rows INTEGER,
  staged_rows INTEGER NOT NULL DEFAULT 0,
  expected_pairs INTEGER NOT NULL CHECK(expected_pairs > 0),
  actual_pairs INTEGER NOT NULL DEFAULT 0,
  completed_at TEXT,
  error_message TEXT,
  content_hash TEXT,
  writer_token TEXT,
  last_recovery_id TEXT,
  PRIMARY KEY (generation_id, region_id),
  UNIQUE (source_run_id),
  FOREIGN KEY (generation_id) REFERENCES snapshot_generations(generation_id)
);

CREATE TABLE IF NOT EXISTS snapshot_staging (
  generation_id TEXT NOT NULL,
  region_id TEXT NOT NULL,
  country_code TEXT NOT NULL,
  country_name TEXT NOT NULL,
  indicator_code TEXT NOT NULL,
  reference_period TEXT NOT NULL,
  value REAL,
  value_status TEXT NOT NULL CHECK(value_status IN ('available','not_available')),
  missing_reason TEXT,
  payload_hash TEXT NOT NULL,
  source_raw_json TEXT NOT NULL,
  source_updated_at TEXT,
  PRIMARY KEY (generation_id, region_id, country_code, indicator_code, reference_period),
  FOREIGN KEY (generation_id, region_id)
    REFERENCES snapshot_region_runs(generation_id, region_id),
  CHECK (
    (value_status='available' AND value IS NOT NULL AND missing_reason IS NULL)
    OR
    (value_status='not_available' AND value IS NULL AND missing_reason IS NOT NULL)
  )
);

CREATE TABLE IF NOT EXISTS snapshot_active (
  singleton_id INTEGER PRIMARY KEY CHECK (singleton_id = 1),
  generation_id TEXT,
  updated_at TEXT,
  FOREIGN KEY (generation_id) REFERENCES snapshot_generations(generation_id)
);

INSERT OR IGNORE INTO snapshot_active(singleton_id,generation_id,updated_at)
VALUES (1,NULL,NULL);

CREATE TABLE IF NOT EXISTS snapshot_promotion_history (
  generation_id TEXT PRIMARY KEY,
  previous_generation_id TEXT,
  promoted_at TEXT NOT NULL,
  FOREIGN KEY (generation_id) REFERENCES snapshot_generations(generation_id),
  FOREIGN KEY (previous_generation_id) REFERENCES snapshot_generations(generation_id)
);

CREATE INDEX IF NOT EXISTS idx_snapshot_staging_generation_region
  ON snapshot_staging(generation_id,region_id);
CREATE INDEX IF NOT EXISTS idx_snapshot_generations_status_created
  ON snapshot_generations(status,created_at DESC);
CREATE INDEX IF NOT EXISTS idx_snapshot_history_promoted
  ON snapshot_promotion_history(promoted_at DESC);


-- Exact expected country/indicator coverage, not only a numeric count.
CREATE TABLE IF NOT EXISTS snapshot_expected_pairs (
  generation_id TEXT NOT NULL,
  region_id TEXT NOT NULL,
  country_code TEXT NOT NULL,
  indicator_code TEXT NOT NULL,
  PRIMARY KEY (generation_id, region_id, country_code, indicator_code),
  FOREIGN KEY (generation_id, region_id)
    REFERENCES snapshot_region_runs(generation_id, region_id)
);

-- Auditable operator-initiated fencing of abandoned writers.
CREATE TABLE IF NOT EXISTS snapshot_recovery_history (
  recovery_id TEXT PRIMARY KEY,
  generation_id TEXT NOT NULL,
  region_id TEXT NOT NULL,
  prior_writer_token_hash TEXT NOT NULL,
  reason TEXT NOT NULL,
  recovered_at TEXT NOT NULL,
  FOREIGN KEY (generation_id, region_id)
    REFERENCES snapshot_region_runs(generation_id, region_id)
);

CREATE INDEX IF NOT EXISTS idx_snapshot_recovery_region_time
  ON snapshot_recovery_history(generation_id, region_id, recovered_at DESC);
