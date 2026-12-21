#!/usr/bin/env python3
"""Contract tests for RADAR GLOBAL systemic shock transmission links."""
from __future__ import annotations

import json
import unittest
from pathlib import Path

from jsonschema import Draft202012Validator, FormatChecker

ROOT = Path(__file__).resolve().parents[2]
SCHEMA_PATH = ROOT / "schemas/radar-global/shock-link.schema.json"
EXAMPLE_PATH = ROOT / "examples/radar-global/shock-link-conceptual.json"


def base_link() -> dict:
    return {
        "link_id": "demo-link-001",
        "source_node": "credit_conditions",
        "target_node": "business_activity",
        "mechanism": "Tighter credit conditions may constrain working capital and investment.",
        "evidence_class": "conceptual_mechanism",
        "status": "not_collected",
        "indicator_ids": ["credit_growth_demo"],
        "evidence": [],
        "reference_period": None,
        "coverage": None,
        "limitations": ["Conceptual mechanism only; no observed causal relationship is asserted."],
        "alternative_explanations": ["Weak demand or a change in fiscal policy may also affect activity."],
        "mitigation_notes": None,
        "review": {
            "review_status": "not_reviewed",
            "reviewer": None,
            "reviewed_at": None,
            "decision_note": None,
        },
    }


class ShockLinkSchemaTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.schema = json.loads(SCHEMA_PATH.read_text(encoding="utf-8"))
        Draft202012Validator.check_schema(cls.schema)
        cls.validator = Draft202012Validator(
            cls.schema, format_checker=FormatChecker()
        )

    def assert_invalid(self, link: dict) -> None:
        self.assertTrue(list(self.validator.iter_errors(link)))

    def test_valid_conceptual_link_without_claiming_observation(self) -> None:
        self.assertEqual(list(self.validator.iter_errors(base_link())), [])

    def test_documented_example_matches_schema(self) -> None:
        example = json.loads(EXAMPLE_PATH.read_text(encoding="utf-8"))
        self.assertEqual(list(self.validator.iter_errors(example)), [])
        self.assertEqual(example["evidence_class"], "conceptual_mechanism")
        self.assertEqual(example["status"], "not_collected")

    def test_observation_requires_source_period_and_coverage(self) -> None:
        link = base_link()
        link.update(evidence_class="observation")
        self.assert_invalid(link)

    def test_observation_with_traceable_source_is_structurally_valid(self) -> None:
        link = base_link()
        link.update(
            evidence_class="observation",
            status="under_review",
            reference_period="2026-Q3",
            coverage="Aggregated national series; synthetic test record.",
            evidence=[{
                "source_name": "Test source (not a real source)",
                "source_type": "official",
                "reference": "https://example.invalid/series/001",
                "accessed_at": "2026-11-15T12:05:00Z",
                "publication_time": "2026-11-15T12:00:00Z",
                "supporting_detail": "Synthetic test evidence only.",
            }],
        )
        self.assertEqual(list(self.validator.iter_errors(link)), [])

    def test_hypothesis_cannot_be_marked_supported(self) -> None:
        link = base_link()
        link.update(evidence_class="hypothesis_scenario", status="supported")
        self.assert_invalid(link)

    def test_supported_link_requires_evidence_and_human_review(self) -> None:
        link = base_link()
        link.update(evidence_class="observation", status="supported")
        link["reference_period"] = "2026-Q3"
        link["coverage"] = "Aggregated synthetic test coverage."
        link["evidence"] = [{
            "source_name": "Test source (not a real source)",
            "source_type": "official",
            "reference": "https://example.invalid/series/001",
            "accessed_at": "2026-11-15T12:05:00Z",
            "publication_time": None,
            "supporting_detail": "Synthetic test evidence only.",
        }]
        self.assert_invalid(link)

    def test_supported_link_with_human_review_is_structurally_valid(self) -> None:
        link = base_link()
        link.update(
            evidence_class="observation",
            status="supported",
            reference_period="2026-Q3",
            coverage="Aggregated synthetic test coverage.",
            evidence=[{
                "source_name": "Test source (not a real source)",
                "source_type": "official",
                "reference": "https://example.invalid/series/001",
                "accessed_at": "2026-11-15T12:05:00Z",
                "publication_time": None,
                "supporting_detail": "Synthetic test evidence only.",
            }],
        )
        link["review"] = {
            "review_status": "human_reviewed",
            "reviewer": "reviewer-demo",
            "reviewed_at": "2026-11-15T13:00:00Z",
            "decision_note": "Structural test only; does not prove causality.",
        }
        self.assertEqual(list(self.validator.iter_errors(link)), [])

    def test_alternative_explanation_is_required(self) -> None:
        link = base_link()
        link["alternative_explanations"] = []
        self.assert_invalid(link)

    def test_unknown_property_is_rejected(self) -> None:
        link = base_link()
        link["causal_certainty"] = "100%"
        self.assert_invalid(link)

    def test_invalid_evidence_timestamp_is_rejected(self) -> None:
        link = base_link()
        link["evidence"] = [{
            "source_name": "Test source (not a real source)",
            "source_type": "official",
            "reference": "https://example.invalid/series/001",
            "accessed_at": "last week",
            "publication_time": None,
            "supporting_detail": None,
        }]
        self.assert_invalid(link)


if __name__ == "__main__":
    unittest.main(verbosity=2)
