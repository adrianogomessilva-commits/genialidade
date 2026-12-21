import json
import tempfile
import unittest
from pathlib import Path

from quantum_lab.materials import lennard_jones_energy
from quantum_lab.reproducible_experiment import run_experiment


class MaterialsToyModelTests(unittest.TestCase):
    def test_lennard_jones_minimum_at_reduced_equilibrium_pair(self):
        energy = lennard_jones_energy([0.0, 2 ** (1 / 6)])
        self.assertAlmostEqual(energy, -1.0, places=8)

    def test_energy_is_symmetric_under_translation(self):
        a = lennard_jones_energy([0.0, 1.2, 2.4])
        b = lennard_jones_energy([8.0, 9.2, 10.4])
        self.assertAlmostEqual(a, b, places=10)

    def test_rejects_overlapping_particles(self):
        with self.assertRaises(ValueError):
            lennard_jones_energy([0.0, 0.0])

    def test_experiment_writes_reproducible_json(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "scan.json"
            first = run_experiment(path)
            second = json.loads(path.read_text(encoding="utf-8"))
            self.assertEqual(first, second)
            self.assertEqual(len(second["results"]), 3)
            self.assertIn("limitations", second)


if __name__ == "__main__":
    unittest.main()
