#!/usr/bin/env python3
"""Contract tests for RADAR GLOBAL observation records (JSON Schema 2020-12)."""
from __future__ import annotations

import json
import unittest
from pathlib import Path

from jsonschema import Draft202012Validator, FormatChecker

ROOT = Path(__file__).resolve().parents[2]
SCHEMA_PATH = ROOT / "schemas/radar-global/observation.schema.json"


def base_record() -> dict:
    return {
        "record_id": "demo-001",
        "subject": "Setor agregado demonstrativo",
        "indicator": "liquidez_corrente",
        "value": 1.25,
        "unit": "ratio",
        "currency": None,
        "reference_period": "2026-Q3",
        "event_time": "2026-10-01T00:00:00Z",
        "publication_time": "2026-11-15T12:00:00Z",
        "collection_time": "2026-11-15T12:05:00Z",
        "verification_time": "2026-11-15T13:00:00Z",
        "source": {
            "name": "Fonte de teste (não é fonte real)",
            "type": "official",
            "reference": "https://example.invalid/dataset/001",
            "accessed_at": "2026-11-15T12:05:00Z",
        },
        "verification_status": "corroborated",
        "coverage": "Exemplo sintético para teste",
        "limitations": ["Não representa uma empresa real."],
        "missing_data_reason": None,
        "method_version": "1.0.0",
        "calculation_version": "1.0.0",
        "reviewer": "revisor-demo",
        "supersedes": None,
        "revision_reason": None,
        "evidence_digest": "a" * 64,
    }


class ObservationSchemaTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.schema = json.loads(SCHEMA_PATH.read_text(encoding="utf-8"))
        Draft202012Validator.check_schema(cls.schema)
        cls.validator = Draft202012Validator(
            cls.schema, format_checker=FormatChecker()
        )

    def assert_invalid(self, record: dict) -> None:
        self.assertTrue(list(self.validator.iter_errors(record)))

    def test_valid_corroborated_record(self) -> None:
        self.assertEqual(list(self.validator.iter_errors(base_record())), [])
        self.assertEqual(base_record()["subject"], "Setor agregado demonstrativo")
        self.assertEqual(base_record()["source"]["name"], "Fonte de teste (não é fonte real)")

    def test_required_source_cannot_be_omitted(self) -> None:
        record = base_record()
        del record["source"]
        self.assert_invalid(record)

    def test_unavailable_requires_reason_and_null_value(self) -> None:
        record = base_record()
        record.update(verification_status="unavailable", value=None)
        record["missing_data_reason"] = "Fonte ainda não publicou o indicador."
        self.assertEqual(list(self.validator.iter_errors(record)), [])

    def test_unavailable_cannot_be_zero(self) -> None:
        record = base_record()
        record.update(
            verification_status="unavailable",
            value=0,
            missing_data_reason="Fonte ainda não publicou o indicador.",
        )
        self.assert_invalid(record)

    def test_unavailable_requires_missing_data_reason(self) -> None:
        record = base_record()
        record.update(verification_status="unavailable", value=None)
        self.assert_invalid(record)

    def test_revision_requires_previous_record_and_reason(self) -> None:
        record = base_record()
        record.update(
            verification_status="revised",
            supersedes="demo-000",
            revision_reason="A fonte corrigiu o valor publicado.",
        )
        self.assertEqual(list(self.validator.iter_errors(record)), [])

    def test_revision_without_reason_is_invalid(self) -> None:
        record = base_record()
        record.update(verification_status="revised", supersedes="demo-000")
        self.assert_invalid(record)

    def test_unknown_property_is_rejected(self) -> None:
        record = base_record()
        record["unreviewed_private_note"] = "unexpected"
        self.assert_invalid(record)

    def test_invalid_datetime_is_rejected(self) -> None:
        record = base_record()
        record["collection_time"] = "yesterday"
        self.assert_invalid(record)


if __name__ == "__main__":
    unittest.main(verbosity=2)
