"""Cadeia harmônica unidimensional didática com extremidades fixas.

Modelo clássico de pequenas oscilações: N massas iguais ligadas por molas
idênticas. Frequências em unidades consistentes; não representa um material
real nem inclui estrutura eletrônica, temperatura ou efeitos quânticos.
"""
from __future__ import annotations

from math import sin, pi, sqrt


def normal_mode_frequencies(
    atoms: int,
    spring_constant: float = 1.0,
    mass: float = 1.0,
) -> tuple[float, ...]:
    """Retorna as N frequências angulares dos modos normais."""
    if not isinstance(atoms, int) or isinstance(atoms, bool) or atoms < 1:
        raise ValueError("atoms deve ser um inteiro >= 1")
    if spring_constant <= 0 or mass <= 0:
        raise ValueError("spring_constant e mass devem ser positivos")
    scale = 2.0 * sqrt(float(spring_constant) / float(mass))
    return tuple(
        scale * sin(mode * pi / (2.0 * (atoms + 1)))
        for mode in range(1, atoms + 1)
    )


def harmonic_energy(amplitude: float, spring_constant: float = 1.0) -> float:
    """Energia potencial de uma coordenada de mola: 1/2 k x²."""
    if spring_constant <= 0:
        raise ValueError("spring_constant deve ser positivo")
    return 0.5 * float(spring_constant) * float(amplitude) ** 2
