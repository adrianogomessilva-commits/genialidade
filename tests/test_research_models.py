import math
import unittest

from atomic_lab.harmonic_chain import harmonic_energy, normal_mode_frequencies
from quantum_lab.decoherence import apply_pure_dephasing
from quantum_lab.quantum_noise import density_trace, state_to_density_matrix
from quantum_lab.quantum_basics import H, apply_single_qubit_gate, zero_state


class DecoherenceTests(unittest.TestCase):
    def setUp(self):
        plus = apply_single_qubit_gate(zero_state(1), H, 0, 1)
        self.rho = state_to_density_matrix(plus, 1)

    def test_zero_time_preserves_coherence(self):
        self.assertEqual(apply_pure_dephasing(self.rho, 0, 2), self.rho)

    def test_coherence_decays_exponentially(self):
        result = apply_pure_dephasing(self.rho, 2, 2)
        self.assertAlmostEqual(result[0][1].real, 0.5 * math.exp(-1))
        self.assertAlmostEqual(result[0][0].real, 0.5)

    def test_trace_is_preserved(self):
        result = apply_pure_dephasing(self.rho, 3, 1)
        self.assertAlmostEqual(density_trace(result).real, 1.0)

    def test_invalid_parameters_are_rejected(self):
        with self.assertRaises(ValueError):
            apply_pure_dephasing(self.rho, -1, 2)


class AtomicModelTests(unittest.TestCase):
    def test_single_mass_frequency(self):
        self.assertAlmostEqual(normal_mode_frequencies(1)[0], math.sqrt(2))

    def test_modes_are_positive_and_ordered(self):
        modes = normal_mode_frequencies(5, spring_constant=2, mass=3)
        self.assertEqual(len(modes), 5)
        self.assertTrue(all(value > 0 for value in modes))
        self.assertEqual(tuple(sorted(modes)), modes)

    def test_harmonic_energy(self):
        self.assertAlmostEqual(harmonic_energy(2, 3), 6.0)

    def test_invalid_model_inputs(self):
        with self.assertRaises(ValueError):
            normal_mode_frequencies(0)
        with self.assertRaises(ValueError):
            normal_mode_frequencies(2, mass=0)


if __name__ == "__main__":
    unittest.main()
