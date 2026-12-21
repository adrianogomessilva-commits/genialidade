import math
import unittest

from atomic_lab.harmonic_chain import (
    harmonic_energy,
    normal_mode_frequencies,
    normal_mode_shapes,
)
from quantum_lab.decoherence import apply_pure_dephasing
from quantum_lab.quantum_noise import density_trace, state_to_density_matrix
from quantum_lab.quantum_basics import H, apply_single_qubit_gate, zero_state


def _jacobi_eigenvalues_symmetric(matrix, tolerance=1e-13, max_iterations=10000):
    """Autovalores por rotações de Jacobi, independente da fórmula fechada."""
    values = [list(map(float, row)) for row in matrix]
    size = len(values)
    if size == 0 or any(len(row) != size for row in values):
        raise ValueError("matrix deve ser quadrada e não vazia")

    for _ in range(max_iterations):
        p, q = 0, 0
        largest = 0.0
        for row in range(size):
            for column in range(row + 1, size):
                candidate = abs(values[row][column])
                if candidate > largest:
                    largest = candidate
                    p, q = row, column

        if largest <= tolerance:
            return tuple(sorted(values[index][index] for index in range(size)))

        off_diagonal = values[p][q]
        tau = (values[q][q] - values[p][p]) / (2.0 * off_diagonal)
        sign = 1.0 if tau >= 0 else -1.0
        tangent = sign / (abs(tau) + math.sqrt(1.0 + tau * tau))
        cosine = 1.0 / math.sqrt(1.0 + tangent * tangent)
        sine = tangent * cosine

        old_pp = values[p][p]
        old_qq = values[q][q]
        for index in range(size):
            if index in (p, q):
                continue
            old_ip = values[index][p]
            old_iq = values[index][q]
            values[index][p] = values[p][index] = (
                cosine * old_ip - sine * old_iq
            )
            values[index][q] = values[q][index] = (
                sine * old_ip + cosine * old_iq
            )

        values[p][p] = old_pp - tangent * off_diagonal
        values[q][q] = old_qq + tangent * off_diagonal
        values[p][q] = values[q][p] = 0.0

    raise AssertionError("método de Jacobi não convergiu dentro do limite")


def _fixed_end_dynamic_matrix(atoms, spring_constant, mass):
    """Matriz dinâmica M⁻¹K para massas iguais e apoios fixos."""
    scale = spring_constant / mass
    return tuple(
        tuple(
            (2.0 * scale if row == column else
             -scale if abs(row - column) == 1 else 0.0)
            for column in range(atoms)
        )
        for row in range(atoms)
    )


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

    def test_non_finite_or_non_numeric_frequency_parameters_are_rejected(self):
        invalid_parameters = (
            {"spring_constant": float("nan")},
            {"spring_constant": float("inf")},
            {"mass": float("-inf")},
            {"mass": float("nan")},
            {"spring_constant": True},
            {"mass": "not-a-number"},
        )
        for parameters in invalid_parameters:
            with self.subTest(parameters=parameters):
                with self.assertRaises(ValueError):
                    normal_mode_frequencies(2, **parameters)

    def test_non_finite_energy_inputs_and_overflow_are_rejected(self):
        invalid_cases = (
            (float("nan"), 1.0),
            (float("inf"), 1.0),
            (1.0, float("inf")),
            (1e308, 1e308),
            (True, 1.0),
        )
        for amplitude, spring_constant in invalid_cases:
            with self.subTest(amplitude=amplitude, spring_constant=spring_constant):
                with self.assertRaises(ValueError):
                    harmonic_energy(amplitude, spring_constant)

    def test_mode_shapes_are_normalized_and_orthogonal(self):
        shapes = normal_mode_shapes(6)
        self.assertEqual(len(shapes), 6)
        for i, mode_i in enumerate(shapes):
            self.assertAlmostEqual(sum(value * value for value in mode_i), 1.0)
            for j, mode_j in enumerate(shapes):
                dot = sum(a * b for a, b in zip(mode_i, mode_j))
                self.assertAlmostEqual(dot, 1.0 if i == j else 0.0)

    def test_mode_shapes_satisfy_fixed_end_eigenvalue_equation(self):
        atoms, spring, mass = 5, 2.5, 1.7
        shapes = normal_mode_shapes(atoms)
        frequencies = normal_mode_frequencies(atoms, spring, mass)

        for shape, frequency in zip(shapes, frequencies):
            for site, displacement in enumerate(shape):
                left = shape[site - 1] if site > 0 else 0.0
                right = shape[site + 1] if site + 1 < atoms else 0.0
                restoring_term = (spring / mass) * (
                    2.0 * displacement - left - right
                )
                self.assertAlmostEqual(
                    restoring_term, frequency**2 * displacement, places=12
                )

    def test_analytical_frequencies_match_independent_matrix_eigenvalues(self):
        for atoms in range(1, 9):
            for spring, mass in ((1.0, 1.0), (2.5, 1.7), (0.75, 3.2)):
                with self.subTest(atoms=atoms, spring=spring, mass=mass):
                    matrix = _fixed_end_dynamic_matrix(atoms, spring, mass)
                    numerical_eigenvalues = _jacobi_eigenvalues_symmetric(matrix)
                    analytical_eigenvalues = tuple(sorted(
                        frequency**2
                        for frequency in normal_mode_frequencies(atoms, spring, mass)
                    ))
                    self.assertEqual(len(numerical_eigenvalues), atoms)
                    for numerical, analytical in zip(
                        numerical_eigenvalues, analytical_eigenvalues
                    ):
                        self.assertAlmostEqual(numerical, analytical, places=11)

    def test_mode_shapes_validate_site_count(self):
        for invalid in (0, -1, True, 2.5):
            with self.subTest(atoms=invalid):
                with self.assertRaises(ValueError):
                    normal_mode_shapes(invalid)


if __name__ == "__main__":
    unittest.main()
