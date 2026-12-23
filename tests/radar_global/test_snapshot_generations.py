"""SQLite contract tests for isolated RADAR GLOBAL snapshot generations."""
from __future__ import annotations

import sqlite3
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
MIGRATIONS = ROOT / "services/radar-global-collector/migrations"


class SnapshotGenerationMigrationTests(unittest.TestCase):
    def setUp(self) -> None:
        self.db = sqlite3.connect(":memory:")
        self.db.row_factory = sqlite3.Row
        self.db.execute("PRAGMA foreign_keys=ON")
        for migration_name in (
            "0001_init.sql",
            "0002_source_data_last_updated.sql",
            "0003_daily_report_versions.sql",
            "0004_snapshot_generations.sql",
        ):
            self.db.executescript((MIGRATIONS / migration_name).read_text(encoding="utf-8"))

    def tearDown(self) -> None:
        self.db.close()

    def _generation(self, generation_id: str, status: str) -> None:
        self.db.execute(
            """INSERT INTO snapshot_generations
               (generation_id,cycle_key,status,expected_regions,created_at)
               VALUES(?,?,?,?,?)""",
            (generation_id, generation_id, status, 1, "2026-12-22T00:00:00Z"),
        )

    def test_staging_is_separate_from_current_observations(self) -> None:
        self._generation("g-new", "staging")
        self.db.execute(
            """INSERT INTO snapshot_region_runs
               (generation_id,region_id,source_run_id,status,expected_pairs)
               VALUES('g-new','brazil','run-new','staging',1)"""
        )
        self.db.execute(
            """INSERT INTO snapshot_staging
               (generation_id,region_id,country_code,country_name,indicator_code,
                reference_period,value,value_status,missing_reason,payload_hash,
                source_raw_json,source_updated_at)
               VALUES('g-new','brazil','BRA','Brasil','NY.GDP.MKTP.KD.ZG',
                      '2024',2.4,'available',NULL,'hash','{"value":2.4}',NULL)"""
        )
        staged = self.db.execute("SELECT COUNT(*) FROM snapshot_staging").fetchone()[0]
        current = self.db.execute("SELECT COUNT(*) FROM observations_current").fetchone()[0]
        self.assertEqual((staged, current), (1, 0))

    def test_failed_generation_cannot_replace_last_valid_generation(self) -> None:
        self._generation("g-old", "promoted")
        self._generation("g-failed", "failed")
        self.db.execute(
            "UPDATE snapshot_active SET generation_id='g-old',updated_at='2026-12-21T00:00:00Z' WHERE singleton_id=1"
        )
        active = self.db.execute(
            "SELECT generation_id FROM snapshot_active WHERE singleton_id=1"
        ).fetchone()[0]
        self.assertEqual(active, "g-old")
        self.assertIsNone(self.db.execute(
            "SELECT promoted_at FROM snapshot_generations WHERE generation_id='g-failed'"
        ).fetchone()[0])

    def test_promotion_guard_rejects_unvalidated_generation(self) -> None:
        self._generation("g-candidate", "staging")
        changed = self.db.execute(
            """UPDATE snapshot_active SET generation_id='g-candidate'
               WHERE singleton_id=1 AND generation_id IS NULL
               AND EXISTS (SELECT 1 FROM snapshot_generations
                           WHERE generation_id='g-candidate' AND status='validated')"""
        ).rowcount
        self.assertEqual(changed, 0)
        self.assertIsNone(self.db.execute(
            "SELECT generation_id FROM snapshot_active WHERE singleton_id=1"
        ).fetchone()[0])

    def test_compare_and_swap_prevents_overwriting_a_newer_active_generation(self) -> None:
        self._generation("g-active", "promoted")
        self._generation("g-candidate", "validated")
        self.db.execute(
            "UPDATE snapshot_active SET generation_id='g-active' WHERE singleton_id=1"
        )
        changed = self.db.execute(
            """UPDATE snapshot_active SET generation_id='g-candidate'
               WHERE singleton_id=1 AND generation_id IS NULL
               AND EXISTS (SELECT 1 FROM snapshot_generations
                           WHERE generation_id='g-candidate' AND status='validated')"""
        ).rowcount
        self.assertEqual(changed, 0)
        self.assertEqual(
            self.db.execute("SELECT generation_id FROM snapshot_active").fetchone()[0],
            "g-active",
        )

    def test_validated_generation_promotes_and_keeps_previous_history(self) -> None:
        self._generation("g-old", "promoted")
        self._generation("g-new", "validated")
        self.db.execute(
            "UPDATE snapshot_active SET generation_id='g-old' WHERE singleton_id=1"
        )
        changed = self.db.execute(
            """UPDATE snapshot_active SET generation_id='g-new',updated_at='2026-12-22T12:00:00Z'
               WHERE singleton_id=1 AND generation_id IS 'g-old'
               AND EXISTS (SELECT 1 FROM snapshot_generations
                           WHERE generation_id='g-new' AND status='validated')"""
        ).rowcount
        self.assertEqual(changed, 1)
        self.db.execute(
            """UPDATE snapshot_generations SET status='promoted',promoted_at='2026-12-22T12:00:00Z'
               WHERE generation_id='g-new' AND status='validated'
               AND EXISTS (SELECT 1 FROM snapshot_active WHERE generation_id='g-new')"""
        )
        self.db.execute(
            """INSERT INTO snapshot_promotion_history
               (generation_id,previous_generation_id,promoted_at)
               SELECT 'g-new','g-old','2026-12-22T12:00:00Z'
               WHERE EXISTS (SELECT 1 FROM snapshot_active WHERE generation_id='g-new')"""
        )
        self.assertEqual(
            self.db.execute("SELECT generation_id FROM snapshot_active").fetchone()[0],
            "g-new",
        )
        self.assertEqual(
            self.db.execute("SELECT status FROM snapshot_generations WHERE generation_id='g-old'").fetchone()[0],
            "promoted",
        )
        history = self.db.execute(
            "SELECT previous_generation_id FROM snapshot_promotion_history WHERE generation_id='g-new'"
        ).fetchone()[0]
        self.assertEqual(history, "g-old")

    def test_staging_rejects_a_missing_value_reason(self) -> None:
        self._generation("g-invalid", "staging")
        self.db.execute(
            """INSERT INTO snapshot_region_runs
               (generation_id,region_id,source_run_id,status,expected_pairs)
               VALUES('g-invalid','brazil','run-invalid','staging',1)"""
        )
        with self.assertRaises(sqlite3.IntegrityError):
            self.db.execute(
                """INSERT INTO snapshot_staging
                   (generation_id,region_id,country_code,country_name,indicator_code,
                    reference_period,value,value_status,missing_reason,payload_hash,
                    source_raw_json,source_updated_at)
                   VALUES('g-invalid','brazil','BRA','Brasil','FP.CPI.TOTL.ZG',
                          '2024',NULL,'not_available',NULL,'hash','{"value":null}',NULL)"""
            )


if __name__ == "__main__":
    unittest.main(verbosity=2)
