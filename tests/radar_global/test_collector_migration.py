"""D1 migration contract tests: immutable observation and daily-report versions."""
from __future__ import annotations

import sqlite3
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
MIGRATIONS = ROOT / "services/radar-global-collector/migrations"


class CollectorMigrationTests(unittest.TestCase):
    def setUp(self) -> None:
        self.db = sqlite3.connect(":memory:")
        self.db.row_factory = sqlite3.Row
        self.db.executescript((MIGRATIONS / "0001_init.sql").read_text(encoding="utf-8"))
        self.db.executescript((MIGRATIONS / "0002_source_data_last_updated.sql").read_text(encoding="utf-8"))
        self.db.executescript((MIGRATIONS / "0003_daily_report_versions.sql").read_text(encoding="utf-8"))

    def tearDown(self) -> None:
        self.db.close()

    def test_catalog_seed_is_explicit(self) -> None:
        counts = {
            table: self.db.execute(f"SELECT COUNT(*) FROM {table}").fetchone()[0]
            for table in ("data_sources", "regions", "region_countries", "indicator_catalog")
        }
        self.assertEqual(counts, {
            "data_sources": 1, "regions": 4, "region_countries": 14, "indicator_catalog": 3
        })

    def test_first_observation_is_archived_as_version_one(self) -> None:
        self._insert_observation()
        version = self.db.execute(
            "SELECT version,value FROM observation_versions"
        ).fetchone()
        self.assertEqual((version["version"],version["value"]),(1,2.4))

    def test_changed_source_record_is_archived_as_next_version(self) -> None:
        self._insert_observation()
        self.db.execute(
            """UPDATE observations_current
            SET value=?,payload_hash=?,source_raw_json=?,version=version+1,last_seen_at=?
            WHERE indicator_code=? AND country_code=? AND reference_period=?""",
            (2.7,"hash-v2",'{"value":2.7}',"2026-12-23T06:00:00Z",
             "NY.GDP.MKTP.KD.ZG","BRA","2024"),
        )
        rows = self.db.execute(
            "SELECT version,value,payload_hash FROM observation_versions ORDER BY version"
        ).fetchall()
        self.assertEqual([(r["version"],r["value"],r["payload_hash"]) for r in rows],
                         [(1,2.4,"hash-v1"),(2,2.7,"hash-v2")])

    def test_unchanged_hash_does_not_create_duplicate_version(self) -> None:
        self._insert_observation()
        self.db.execute(
            """UPDATE observations_current SET last_seen_at=?
            WHERE indicator_code=? AND country_code=? AND reference_period=?""",
            ("2026-12-24T06:00:00Z","NY.GDP.MKTP.KD.ZG","BRA","2024"),
        )
        count = self.db.execute("SELECT COUNT(*) FROM observation_versions").fetchone()[0]
        self.assertEqual(count,1)

    def test_source_null_remains_null_and_is_versioned(self) -> None:
        self.db.execute(
            """INSERT INTO observations_current
            (region_id,country_code,country_name,indicator_code,reference_period,value,
             value_status,missing_reason,payload_hash,source_raw_json,version,
             first_seen_at,last_seen_at,source_updated_at)
            VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
            ("brazil","BRA","Brasil","FP.CPI.TOTL.ZG","2024",None,"not_available",
             "A fonte não forneceu valor.","hash-null",'{"value":null}',1,
             "2026-12-22T06:00:00Z","2026-12-22T06:00:00Z",None),
        )
        row = self.db.execute(
            "SELECT value,value_status,missing_reason FROM observation_versions"
        ).fetchone()
        self.assertIsNone(row["value"])
        self.assertEqual(row["value_status"],"not_available")
        self.assertTrue(row["missing_reason"])

    def test_daily_report_insert_creates_version_one(self) -> None:
        self._insert_report('{"status":"unavailable"}')
        row = self.db.execute(
            "SELECT version,overall_status,report_json FROM daily_report_versions"
        ).fetchone()
        self.assertEqual(row["version"],1)
        self.assertEqual(row["overall_status"],"unavailable")
        self.assertEqual(row["report_json"],'{"status":"unavailable"}')

    def test_daily_report_revision_is_archived_without_overwriting_prior(self) -> None:
        self._insert_report('{"status":"unavailable"}')
        self.db.execute(
            """INSERT INTO daily_reports(report_date,generated_at,overall_status,report_json,version)
            VALUES(?,?,?,?,1)
            ON CONFLICT(report_date) DO UPDATE SET
              version=CASE WHEN daily_reports.report_json<>excluded.report_json
                            THEN daily_reports.version+1 ELSE daily_reports.version END,
              generated_at=excluded.generated_at,overall_status=excluded.overall_status,
              report_json=excluded.report_json""",
            ("2026-12-22","2026-12-22T22:00:00Z","delayed",'{"status":"delayed"}'),
        )
        rows = self.db.execute(
            "SELECT version,overall_status,report_json FROM daily_report_versions ORDER BY version"
        ).fetchall()
        self.assertEqual([(r["version"],r["overall_status"],r["report_json"]) for r in rows],
                         [(1,"unavailable",'{"status":"unavailable"}'),
                          (2,"delayed",'{"status":"delayed"}')])

    def test_identical_daily_report_refresh_does_not_create_new_version(self) -> None:
        self._insert_report('{"status":"unavailable"}')
        self.db.execute(
            """INSERT INTO daily_reports(report_date,generated_at,overall_status,report_json,version)
            VALUES(?,?,?,?,1)
            ON CONFLICT(report_date) DO UPDATE SET
              version=CASE WHEN daily_reports.report_json<>excluded.report_json
                            THEN daily_reports.version+1 ELSE daily_reports.version END,
              generated_at=excluded.generated_at,overall_status=excluded.overall_status,
              report_json=excluded.report_json""",
            ("2026-12-22","2026-12-22T23:00:00Z","unavailable",'{"status":"unavailable"}'),
        )
        count = self.db.execute("SELECT COUNT(*) FROM daily_report_versions").fetchone()[0]
        current = self.db.execute("SELECT version FROM daily_reports").fetchone()[0]
        self.assertEqual((count,current),(1,1))

    def _insert_observation(self) -> None:
        self.db.execute(
            """INSERT INTO observations_current
            (region_id,country_code,country_name,indicator_code,reference_period,value,
             value_status,missing_reason,payload_hash,source_raw_json,version,
             first_seen_at,last_seen_at,source_updated_at)
            VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
            ("brazil","BRA","Brasil","NY.GDP.MKTP.KD.ZG","2024",2.4,"available",
             None,"hash-v1",'{"value":2.4}',1,"2026-12-22T06:00:00Z",
             "2026-12-22T06:00:00Z",None),
        )

    def _insert_report(self, payload: str) -> None:
        self.db.execute(
            """INSERT INTO daily_reports
            (report_date,generated_at,overall_status,report_json,version)
            VALUES(?,?,?,?,1)""",
            ("2026-12-22","2026-12-22T22:00:00Z","unavailable",payload),
        )


if __name__ == "__main__":
    unittest.main(verbosity=2)
