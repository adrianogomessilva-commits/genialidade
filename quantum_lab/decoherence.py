"""Modelo didático de decoerência por desfasamento puro.

Atenua coerências da matriz densidade por exp(-t/T2). Não é ajuste
experimental nem modelo completo de um dispositivo físico.
"""
from __future__ import annotations

from math import exp
from typing import Sequence

from .quantum_noise import DensityMatrix, density_trace


def apply_pure_dephasing(
    density: Sequence[Sequence[complex]],
    elapsed_time: float,
    coherence_time: float,
    target: int = 0,
    num_qubits: int = 1,
) -> DensityMatrix:
    """Aplica exp(-t/T2) aos elementos que diferem no qubit escolhido."""
    if not isinstance(num_qubits, int) or isinstance(num_qubits, bool) or num_qubits < 1:
        raise ValueError("num_qubits deve ser inteiro >= 1")
    if not isinstance(target, int) or isinstance(target, bool) or not 0 <= target < num_qubits:
        raise ValueError("target fora do intervalo de qubits")
    if elapsed_time < 0:
        raise ValueError("elapsed_time deve ser >= 0")
    if coherence_time <= 0:
        raise ValueError("coherence_time deve ser > 0")
    dimension = 1 << num_qubits
    if len(density) != dimension or any(len(row) != dimension for row in density):
        raise ValueError("Dimensão da matriz incompatível com num_qubits")
    # Validar matriz quadrada e traço definido antes de transformar.
    density_trace(density)
    mask = 1 << (num_qubits - 1 - target)
    factor = exp(-float(elapsed_time) / float(coherence_time))
    return tuple(
        tuple(
            complex(value) * factor
            if bool(i & mask) != bool(j & mask) else complex(value)
            for j, value in enumerate(row)
        )
        for i, row in enumerate(density)
    )
