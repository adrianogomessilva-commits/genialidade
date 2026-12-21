"""Testes de validação e invariantes dos modelos didáticos."""

import math
import unittest

from quantum_lab.materials import lennard_jones_energy
from quantum_lab.quantum_noise import (
    apply_phase_damping,
    apply_phase_flip,
    density_trace,
    state_to_density_matrix,
)


class QuantumNoiseValidationTests(unittest.TestCase):
    def setUp(self):
        amplitude = 1 / math.sqrt(2)
        self.bell = state_to_density_matrix(
            [amplitude, 0, 0, amplitude], num_qubits=2
        )

    def test_channels_preserve_trace_and_diagonal(self):
        for channel, parameter in (
            (apply_phase_flip, 0.37),
            (apply_phase_damping, 0.37),
        ):
            result = channel(self.bell, parameter, target=0, num_qubits=2)
            self.assertAlmostEqual(density_trace(result).real, 1.0)
            for index in range(4):
                self.assertAlmostEqual(result[index][index].real,
                                       self.bell[index][index].real)

    def test_channels_preserve_hermiticity(self):
        for channel in (apply_phase_flip, apply_phase_damping):
            result = channel(self.bell, 0.4, target=1, num_qubits=2)
            for row in range(4):
                for column in range(4):
                    self.assertAlmostEqual(
                        result[row][column],
                        result[column][row].conjugate(),
                    )

    def test_invalid_channel_parameters_are_rejected(self):
        for channel, parameter_name in (
            (apply_phase_flip, "probability"),
            (apply_phase_damping, "gamma"),
        ):
            for invalid in (-0.01, 1.01, float("nan"), float("inf"), True):
                with self.subTest(channel=channel.__name__, value=invalid):
                    with self.assertRaises(ValueError):
                        channel(self.bell, invalid, target=0, num_qubits=2)

    def test_invalid_target_and_matrix_dimensions_are_rejected(self):
        for channel in (apply_phase_flip, apply_phase_damping):
            with self.assertRaises(ValueError):
                channel(self.bell, 0.2, target=2, num_qubits=2)
            with self.assertRaises(ValueError):
                channel(((1.0, 0.0),), 0.2, target=0, num_qubits=2)


class AtomicScaleToyModelValidationTests(unittest.TestCase):
    def test_overlapping_particles_are_rejected(self):
        with self.assertRaises(ValueError):
            lennard_jones_energy([0.0, 0.0])

    def test_non_finite_or_non_positive_parameters_are_rejected(self):
        invalid_cases = (
            ([0.0, 1.0], float("nan"), 1.0, 3.0),
            ([0.0, 1.0], 1.0, 0.0, 3.0),
            ([0.0, float("inf")], 1.0, 1.0, 3.0),
        )
        for positions, epsilon, sigma, cutoff in invalid_cases:
            with self.subTest(positions=positions, epsilon=epsilon,
                              sigma=sigma, cutoff=cutoff):
                with self.assertRaises(ValueError):
                    lennard_jones_energy(positions, epsilon, sigma, cutoff)


if __name__ == "__main__":
    unittest.main()
