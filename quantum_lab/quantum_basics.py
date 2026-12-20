"""Simulador didático de circuitos quânticos pequenos.

É uma simulação clássica de vetores de estado; não acessa hardware quântico.
Convenção: o qubit 0 é o bit mais significativo na base computacional.
"""
from __future__ import annotations

from math import isclose
from typing import Sequence

Complex = complex
State = tuple[Complex, ...]
Matrix2 = tuple[tuple[Complex, Complex], tuple[Complex, Complex]]

I: Matrix2 = ((1 + 0j, 0j), (0j, 1 + 0j))
X: Matrix2 = ((0j, 1 + 0j), (1 + 0j, 0j))
H: Matrix2 = (
    (1 / (2 ** 0.5) + 0j, 1 / (2 ** 0.5) + 0j),
    (1 / (2 ** 0.5) + 0j, -1 / (2 ** 0.5) + 0j),
)


def zero_state(num_qubits: int) -> State:
    """Retorna |00...0>; exige pelo menos um qubit."""
    if not isinstance(num_qubits, int) or isinstance(num_qubits, bool) or num_qubits < 1:
        raise ValueError("num_qubits deve ser um inteiro >= 1")
    return (1 + 0j,) + (0j,) * ((1 << num_qubits) - 1)


def norm_squared(state: Sequence[Complex]) -> float:
    """Calcula a norma ao quadrado do vetor de estado."""
    return float(sum(abs(amplitude) ** 2 for amplitude in state))


def validate_state(state: Sequence[Complex], num_qubits: int) -> None:
    if len(state) != (1 << num_qubits):
        raise ValueError("O tamanho do estado deve ser 2 ** num_qubits")
    if not isclose(norm_squared(state), 1.0, rel_tol=1e-9, abs_tol=1e-9):
        raise ValueError("O vetor de estado deve estar normalizado")


def apply_single_qubit_gate(
    state: Sequence[Complex], gate: Matrix2, target: int, num_qubits: int
) -> State:
    """Aplica uma matriz 2x2 a um qubit, mantendo os demais inalterados."""
    if not isinstance(num_qubits, int) or isinstance(num_qubits, bool) or num_qubits < 1:
        raise ValueError("num_qubits deve ser um inteiro >= 1")
    validate_state(state, num_qubits)
    if not isinstance(target, int) or isinstance(target, bool) or not 0 <= target < num_qubits:
        raise ValueError("target fora do intervalo de qubits")
    if len(gate) != 2 or any(len(row) != 2 for row in gate):
        raise ValueError("gate deve ser uma matriz 2x2")

    mask = 1 << (num_qubits - 1 - target)
    result = [0j] * len(state)
    for index in range(len(state)):
        if index & mask:
            continue
        partner = index | mask
        a0, a1 = state[index], state[partner]
        result[index] = gate[0][0] * a0 + gate[0][1] * a1
        result[partner] = gate[1][0] * a0 + gate[1][1] * a1
    return tuple(result)


def apply_cnot(state: Sequence[Complex], control: int, target: int, num_qubits: int) -> State:
    """Aplica CNOT; controle e alvo precisam ser qubits diferentes."""
    if not isinstance(num_qubits, int) or isinstance(num_qubits, bool) or num_qubits < 2:
        raise ValueError("CNOT exige num_qubits >= 2")
    validate_state(state, num_qubits)
    valid = range(num_qubits)
    if control not in valid or target not in valid or control == target:
        raise ValueError("controle e alvo devem ser qubits distintos e válidos")

    control_mask = 1 << (num_qubits - 1 - control)
    target_mask = 1 << (num_qubits - 1 - target)
    result = [0j] * len(state)
    for index, amplitude in enumerate(state):
        destination = index ^ target_mask if index & control_mask else index
        result[destination] = amplitude
    return tuple(result)


def measurement_probabilities(state: Sequence[Complex], num_qubits: int) -> tuple[float, ...]:
    """Probabilidades de medir cada estado da base computacional."""
    validate_state(state, num_qubits)
    return tuple(float(abs(amplitude) ** 2) for amplitude in state)


def bell_state() -> State:
    """Constrói (|00> + |11>) / sqrt(2) por H no primeiro qubit e CNOT."""
    state = zero_state(2)
    state = apply_single_qubit_gate(state, H, target=0, num_qubits=2)
    return apply_cnot(state, control=0, target=1, num_qubits=2)
