"""Modelos didáticos de ruído para matrizes densidade.

A implementação representa um canal de inversão de fase (phase-flip)
em um qubit. É um modelo matemático idealizado, não uma medição de hardware.
"""
from __future__ import annotations

from typing import Sequence

from .quantum_basics import State, validate_state


DensityMatrix = tuple[tuple[complex, ...], ...]


def state_to_density_matrix(state: Sequence[complex], num_qubits: int) -> DensityMatrix:
    """Converte |psi> em rho = |psi><psi|."""
    validate_state(state, num_qubits)
    return tuple(
        tuple(amplitude * other.conjugate() for other in state)
        for amplitude in state
    )


def apply_phase_flip(
    density: Sequence[Sequence[complex]],
    probability: float,
    target: int,
    num_qubits: int,
) -> DensityMatrix:
    """Aplica canal phase-flip: rho'=(1-p)rho + p Z rho Z no qubit alvo.

    Elementos cuja linha e coluna diferem no bit alvo são multiplicados
    por (1 - 2p). A operação preserva o traço e modela perda de coerência
    de fase para este canal específico.
    """
    if not isinstance(num_qubits, int) or isinstance(num_qubits, bool) or num_qubits < 1:
        raise ValueError("num_qubits deve ser um inteiro >= 1")
    if not isinstance(target, int) or isinstance(target, bool) or not 0 <= target < num_qubits:
        raise ValueError("target fora do intervalo de qubits")
    if not isinstance(probability, (int, float)) or isinstance(probability, bool):
        raise ValueError("probability deve ser um número entre 0 e 1")
    if not 0 <= probability <= 1:
        raise ValueError("probability deve estar entre 0 e 1")

    dimension = 1 << num_qubits
    if len(density) != dimension or any(len(row) != dimension for row in density):
        raise ValueError("A matriz densidade deve ter dimensão 2**n por 2**n")

    mask = 1 << (num_qubits - 1 - target)
    coherence_factor = 1 - 2 * probability
    result = []
    for row_index, row in enumerate(density):
        new_row = []
        for column_index, value in enumerate(row):
            if bool(row_index & mask) != bool(column_index & mask):
                value = value * coherence_factor
            new_row.append(complex(value))
        result.append(tuple(new_row))
    return tuple(result)


def density_trace(density: Sequence[Sequence[complex]]) -> complex:
    """Retorna o traço da matriz densidade."""
    if not density or any(len(row) != len(density) for row in density):
        raise ValueError("A matriz deve ser quadrada e não vazia")
    return sum(density[index][index] for index in range(len(density)))


def apply_phase_damping(
    density: Sequence[Sequence[complex]],
    gamma: float,
    target: int,
    num_qubits: int,
) -> DensityMatrix:
    """Aplica amortecimento de fase por Kraus em um qubit.

    Convenção: K0=diag(1, sqrt(1-gamma)) e
    K1=diag(0, sqrt(gamma)). Assim, coerências entre estados que
    diferem no qubit alvo são multiplicadas por sqrt(1-gamma).
    gamma=0 mantém a matriz; gamma=1 elimina essas coerências.
    """
    if not isinstance(num_qubits, int) or isinstance(num_qubits, bool) or num_qubits < 1:
        raise ValueError("num_qubits deve ser um inteiro >= 1")
    if not isinstance(target, int) or isinstance(target, bool) or not 0 <= target < num_qubits:
        raise ValueError("target fora do intervalo de qubits")
    if not isinstance(gamma, (int, float)) or isinstance(gamma, bool):
        raise ValueError("gamma deve ser um número entre 0 e 1")
    if not 0 <= gamma <= 1:
        raise ValueError("gamma deve estar entre 0 e 1")

    dimension = 1 << num_qubits
    if len(density) != dimension or any(len(row) != dimension for row in density):
        raise ValueError("A matriz densidade deve ter dimensão 2**n por 2**n")

    mask = 1 << (num_qubits - 1 - target)
    coherence_factor = (1 - gamma) ** 0.5
    result = []
    for row_index, row in enumerate(density):
        new_row = []
        for column_index, value in enumerate(row):
            if bool(row_index & mask) != bool(column_index & mask):
                value = value * coherence_factor
            new_row.append(complex(value))
        result.append(tuple(new_row))
    return tuple(result)
