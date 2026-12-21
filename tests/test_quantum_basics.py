import unittest

from quantum_lab.quantum_basics import (
    H, X, apply_cnot, apply_single_qubit_gate, bell_state,
    measurement_probabilities, norm_squared, zero_state,
)


class QuantumBasicsTests(unittest.TestCase):
    def test_zero_state_and_x_gate(self):
        self.assertEqual(zero_state(1), (1 + 0j, 0j))
        self.assertEqual(apply_single_qubit_gate(zero_state(1), X, 0, 1), (0j, 1 + 0j))

    def test_hadamard_creates_equal_probabilities(self):
        state = apply_single_qubit_gate(zero_state(1), H, 0, 1)
        self.assertAlmostEqual(norm_squared(state), 1.0)
        for probability in measurement_probabilities(state, 1):
            self.assertAlmostEqual(probability, 0.5)

    def test_bell_state_has_correlated_outcomes(self):
        state = bell_state()
        probabilities = measurement_probabilities(state, 2)
        self.assertAlmostEqual(probabilities[0], 0.5)
        self.assertAlmostEqual(probabilities[3], 0.5)
        self.assertAlmostEqual(probabilities[1], 0.0)
        self.assertAlmostEqual(probabilities[2], 0.0)

    def test_cnot_flips_target_only_when_control_is_one(self):
        state = (0j, 0j, 1 + 0j, 0j)  # |10>
        self.assertEqual(apply_cnot(state, 0, 1, 2), (0j, 0j, 0j, 1 + 0j))

    def test_invalid_inputs_are_rejected(self):
        with self.assertRaises(ValueError):
            zero_state(0)
        with self.assertRaises(ValueError):
            apply_single_qubit_gate((1 + 0j, 0j), H, 1, 1)
        with self.assertRaises(ValueError):
            apply_cnot(zero_state(2), 0, 0, 2)


if __name__ == "__main__":
    unittest.main()
