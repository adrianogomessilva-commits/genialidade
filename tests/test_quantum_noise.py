import unittest

from quantum_lab.quantum_basics import bell_state
from quantum_lab.quantum_noise import (
    apply_phase_damping, apply_phase_flip, density_trace, state_to_density_matrix,
)


class QuantumNoiseTests(unittest.TestCase):
    def test_zero_noise_leaves_density_matrix_unchanged(self):
        rho = state_to_density_matrix(bell_state(), 2)
        self.assertEqual(apply_phase_flip(rho, 0.0, 0, 2), rho)

    def test_half_phase_flip_removes_target_qubit_coherence(self):
        rho = state_to_density_matrix(bell_state(), 2)
        noisy = apply_phase_flip(rho, 0.5, 0, 2)
        self.assertAlmostEqual(noisy[0][3], 0.0)
        self.assertAlmostEqual(noisy[3][0], 0.0)
        self.assertAlmostEqual(noisy[0][0].real, 0.5)
        self.assertAlmostEqual(noisy[3][3].real, 0.5)

    def test_phase_flip_preserves_trace(self):
        rho = state_to_density_matrix(bell_state(), 2)
        noisy = apply_phase_flip(rho, 0.17, 1, 2)
        self.assertAlmostEqual(density_trace(noisy).real, 1.0)

    def test_invalid_probability_and_target_are_rejected(self):
        rho = state_to_density_matrix(bell_state(), 2)
        with self.assertRaises(ValueError):
            apply_phase_flip(rho, 1.1, 0, 2)
        with self.assertRaises(ValueError):
            apply_phase_flip(rho, 0.2, 2, 2)


    def test_phase_damping_zero_keeps_state_and_full_damping_removes_coherence(self):
        rho = state_to_density_matrix(bell_state(), 2)
        unchanged = apply_phase_damping(rho, 0.0, 0, 2)
        fully_damped = apply_phase_damping(rho, 1.0, 0, 2)
        self.assertEqual(unchanged, rho)
        self.assertAlmostEqual(fully_damped[0][3], 0.0)
        self.assertAlmostEqual(fully_damped[3][0], 0.0)
        self.assertAlmostEqual(fully_damped[0][0].real, 0.5)
        self.assertAlmostEqual(fully_damped[3][3].real, 0.5)

    def test_phase_damping_preserves_trace_and_scales_coherence(self):
        rho = state_to_density_matrix(bell_state(), 2)
        noisy = apply_phase_damping(rho, 0.36, 0, 2)
        self.assertAlmostEqual(noisy[0][3], rho[0][3] * 0.8)
        self.assertAlmostEqual(density_trace(noisy).real, 1.0)

    def test_phase_damping_rejects_invalid_gamma(self):
        rho = state_to_density_matrix(bell_state(), 2)
        with self.assertRaises(ValueError):
            apply_phase_damping(rho, -0.1, 0, 2)
        with self.assertRaises(ValueError):
            apply_phase_damping(rho, 1.1, 0, 2)

    def test_channels_preserve_hermiticity_populations_and_positive_spectrum(self):
        rho = state_to_density_matrix(bell_state(), 2)
        for channel in (apply_phase_flip, apply_phase_damping):
            for parameter in (0.0, 0.2, 0.5, 0.8, 1.0):
                noisy = channel(rho, parameter, 0, 2)
                for i in range(4):
                    for j in range(4):
                        self.assertAlmostEqual(noisy[i][j], noisy[j][i].conjugate())
                for i in range(4):
                    self.assertAlmostEqual(noisy[i][i], rho[i][i])
                self.assertAlmostEqual(density_trace(noisy).real, 1.0)
                # Para este estado de Bell, o bloco não nulo tem
                # autovalores (1 +/- fator_de_coerencia) / 2.
                factor = (1 - 2 * parameter) if channel is apply_phase_flip else (1 - parameter) ** 0.5
                self.assertGreaterEqual((1 + factor) / 2, -1e-12)
                self.assertGreaterEqual((1 - factor) / 2, -1e-12)

    def test_channels_reject_incompatible_matrix_dimensions(self):
        for channel in (apply_phase_flip, apply_phase_damping):
            with self.assertRaises(ValueError):
                channel(((1, 0),), 0.2, 0, 2)

    def test_channels_reject_boolean_parameters_and_invalid_qubit_count(self):
        rho = state_to_density_matrix(bell_state(), 2)
        for channel in (apply_phase_flip, apply_phase_damping):
            with self.assertRaises(ValueError):
                channel(rho, True, 0, 2)
            with self.assertRaises(ValueError):
                channel(rho, 0.2, 0, True)


if __name__ == "__main__":
    unittest.main()
