"""Modelo toy 1D de partículas com potencial de Lennard-Jones.

Serve apenas para ensino e testes de software; não é DFT, dinâmica molecular
validada nem previsão de propriedades de materiais reais.
"""
from __future__ import annotations

from math import isfinite
from typing import Sequence


def lennard_jones_energy(positions: Sequence[float], epsilon: float = 1.0,
                         sigma: float = 1.0, cutoff: float = 3.0) -> float:
    """Energia potencial total de pares em 1D, em unidades reduzidas."""
    _validate(positions, epsilon, sigma, cutoff)
    total = 0.0
    for i in range(len(positions)):
        for j in range(i + 1, len(positions)):
            r = abs(positions[j] - positions[i])
            if r == 0:
                raise ValueError("partículas não podem ocupar a mesma posição")
            if r < cutoff:
                sr6 = (sigma / r) ** 6
                total += 4 * epsilon * (sr6 * sr6 - sr6)
    return total


def _validate(positions: Sequence[float], epsilon: float,
              sigma: float, cutoff: float) -> None:
    if len(positions) < 2 or any(not isfinite(float(x)) for x in positions):
        raise ValueError("informe ao menos duas posições finitas")
    if not all(isfinite(float(x)) and x > 0 for x in (epsilon, sigma, cutoff)):
        raise ValueError("epsilon, sigma e cutoff devem ser positivos e finitos")
