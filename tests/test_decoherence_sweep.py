import unittest

from quantum_lab.decoherence_sweep import run_decoherence_sweep


class DecoherenceSweepTests(unittest.TestCase):
    def test_sweep_has_five_ordered_parameter_values(self):
        result = run_decoherence_sweep()
        self.assertEqual(result["parameter_values"], [0.0, 0.25, 0.5, 0.75, 1.0])
        self.assertEqual(len(result["results"]), 5)

    def test_channels_have_distinct_coherence_curves(self):
        rows = run_decoherence_sweep()["results"]
        initial = 0.5
        for row in rows:
            value = row["parameter"]
            self.assertAlmostEqual(
                row["phase_flip"]["coherence_abs"],
                initial * abs(1 - 2 * value),
            )
            self.assertAlmostEqual(
                row["phase_damping"]["coherence_abs"],
                initial * (1 - value) ** 0.5,
            )

    def test_both_channels_preserve_trace(self):
        for row in run_decoherence_sweep()["results"]:
            self.assertAlmostEqual(row["phase_flip"]["trace_real"], 1.0)
            self.assertAlmostEqual(row["phase_damping"]["trace_real"], 1.0)

    def test_result_declares_educational_limitations(self):
        result = run_decoherence_sweep()
        self.assertTrue(result["limitations"])
        self.assertIn("não é experimento físico", result["limitations"][0])


if __name__ == "__main__":
    unittest.main()
