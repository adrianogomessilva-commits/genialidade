"""Cadeia harmônica unidimensional didática com extremidades fixas.

Modelo clássico de pequenas oscilações: N massas iguais ligadas por molas
idênticas. Frequências e modos são analíticos em unidades consistentes; o
modelo não representa um material real nem inclui estrutura eletrônica,
temperatura ou efeitos quânticos.
"""
from __future__ import annotations

from math import isfinite, sin, pi, sqrt


def _finite_real(value: float, name: str) -> float:
    """Converte uma entrada numérica e rejeita valores não finitos."""
    if isinstance(value, bool):
        raise ValueError(f"{name} deve ser um número real finito")
    try:
        number = float(value)
    except (TypeError, ValueError, OverflowError) as exc:
        raise ValueError(f"{name} deve ser um número real finito") from exc
    if not isfinite(number):
        raise ValueError(f"{name} deve ser um número real finito")
    return number


def _validate_atom_count(atoms: int) -> None:
    if not isinstance(atoms, int) or isinstance(atoms, bool) or atoms < 1:
        raise ValueError("atoms deve ser um inteiro >= 1")


def normal_mode_frequencies(
    atoms: int,
    spring_constant: float = 1.0,
    mass: float = 1.0,
) -> tuple[float, ...]:
    """Retorna as N frequências angulares dos modos normais."""
    _validate_atom_count(atoms)
    spring = _finite_real(spring_constant, "spring_constant")
    particle_mass = _finite_real(mass, "mass")
    if spring <= 0 or particle_mass <= 0:
        raise ValueError("spring_constant e mass devem ser positivos")

    scale = 2.0 * sqrt(spring / particle_mass)
    if not isfinite(scale):
        raise ValueError("a escala de frequência deve ser finita")

    frequencies = tuple(
        scale * sin(mode * pi / (2.0 * (atoms + 1)))
        for mode in range(1, atoms + 1)
    )
    if not all(isfinite(value) for value in frequencies):
        raise ValueError("as frequências calculadas devem ser finitas")
    return frequencies


def normal_mode_shapes(atoms: int) -> tuple[tuple[float, ...], ...]:
    """Retorna os modos normais ortonormais para N sítios com extremidades fixas.

    Cada linha representa um modo e contém os deslocamentos normalizados dos
    N sítios móveis. Os deslocamentos nos apoios, fora do vetor, são zero.
    """
    _validate_atom_count(atoms)
    normalization = sqrt(2.0 / (atoms + 1))
    return tuple(
        tuple(
            normalization * sin(mode * pi * site / (atoms + 1))
            for site in range(1, atoms + 1)
        )
        for mode in range(1, atoms + 1)
    )


def harmonic_energy(amplitude: float, spring_constant: float = 1.0) -> float:
    """Energia potencial de uma coordenada de mola: 1/2 k x²."""
    displacement = _finite_real(amplitude, "amplitude")
    spring = _finite_real(spring_constant, "spring_constant")
    if spring <= 0:
        raise ValueError("spring_constant deve ser positivo")

    try:
        energy = 0.5 * spring * displacement**2
    except OverflowError as exc:
        raise ValueError("a energia calculada deve ser finita") from exc
    if not isfinite(energy):
        raise ValueError("a energia calculada deve ser finita")
    return energy
