#!/usr/bin/env python3
"""Contract tests for RADAR GLOBAL time-series metadata and observations."""
from __future__ import annotations

import json
import unittest
from pathlib import Path

from jsonschema import Draft202012Validator, FormatChecker

ROOT = Path(__file__).resolve().parents[2]
SCHEMA_PATH = ROOT / "schemas/radar-global/time-series.schema.json"
EXAMPLE_PATH = ROOT / "examples/radar-global/time-series-metadata-only.json"


class TimeSeriesSchemaTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.schema = json.loads(SCHEMA_PATH.read_text(encoding="utf-8"))
        Draft202012Validator.check_schema(cls.schema)
        cls.validator = Draft202012Validator(
            cls.schema, format_checker=FormatChecker()
        )
        cls.example = json.loads(EXAMPLE_PATH.read_text(encoding="utf-8"))

    def test_metadata_only_example_is_valid(self) -> None:
        self.assertEqual(list(self.validator.iter_errors(self.example)), [])
        self.assertEqual(self.example["collection_status"], "metadata_only")
        self.assertEqual(self.example["observations"], [])

    def test_unverified_license_is_not_presented_as_permission(self) -> None:
        record = dict(self.example)
        record["license_status"] = "unknown"
        self.assertEqual(list(self.validator.iter_errors(record)), [])

    def test_missing_observation_cannot_be_zero(self) -> None:
        record = json.loads(json.dumps(self.example))
        record["observations"] = [{
            "reference_period": "2026-Q3",
            "value": 0,
            "status": "not_collected",
            "missing_reason": "Nenhuma coleta foi realizada."
        }]
        self.assertTrue(list(self.validator.iter_errors(record)))

    def test_missing_observation_requires_reason(self) -> None:
        record = json.loads(json.dumps(self.example))
        record["observations"] = [{
            "reference_period": "2026-Q3",
            "value": None,
            "status": "not_collected"
        }]
        self.assertTrue(list(self.validator.iter_errors(record)))

    def test_revised_observation_requires_revision_note(self) -> None:
        record = json.loads(json.dumps(self.example))
        record["observations"] = [{
            "reference_period": "2026-Q3",
            "value": 12.5,
            "status": "revised"
        }]
        self.assertTrue(list(self.validator.iter_errors(record)))

    def test_valid_revised_observation(self) -> None:
        record = json.loads(json.dumps(self.example))
        record["observations"] = [{
            "reference_period": "2026-Q3",
            "value": 12.5,
            "status": "revised",
            "revision_note": "Valor revisto pela fonte."
        }]
        self.assertEqual(list(self.validator.iter_errors(record)), [])

    def test_unknown_property_is_rejected(self) -> None:
        record = dict(self.example)
        record["silent_estimate"] = 0
        self.assertTrue(list(self.validator.iter_errors(record)))

    def test_invalid_source_uri_is_rejected(self) -> None:
        record = dict(self.example)
        record["source_reference"] = "not-a-uri"
        self.assertTrue(list(self.validator.iter_errors(record)))


if __name__ == "__main__":
    unittest.main(verbosity=2)
