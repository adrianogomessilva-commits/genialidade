"""Varredura reproduzível de dois canais didáticos de decoerência.

Os valores são calculados por simulação clássica de um estado de Bell;
não são medições nem estimativas de um dispositivo físico.
"""
from __future__ import annotations

import json
from pathlib import Path

from .quantum_basics import bell_state
from .quantum_noise import (
    apply_phase_damping,
    apply_phase_flip,
    density_trace,
    state_to_density_matrix,
)


GAMMA_VALUES = (0.0, 0.25, 0.5, 0.75, 1.0)


def run_decoherence_sweep():
    """Retorna resultados comparáveis para phase-flip e phase-damping."""
    initial = state_to_density_matrix(bell_state(), 2)
    initial_coherence = abs(initial[0][3])
    rows = []

    for value in GAMMA_VALUES:
        phase_flip = apply_phase_flip(initial, value, 0, 2)
        phase_damping = apply_phase_damping(initial, value, 0, 2)
        rows.append({
            "parameter": value,
            "phase_flip": {
                "coherence_abs": float(abs(phase_flip[0][3])),
                "trace_real": float(density_trace(phase_flip).real),
            },
            "phase_damping": {
                "coherence_abs": float(abs(phase_damping[0][3])),
                "trace_real": float(density_trace(phase_damping).real),
            },
        })

    return {
        "title": "Varredura didática de decoerência",
        "state": "Bell |00> + |11> normalizado",
        "target_qubit": 0,
        "initial_coherence_abs": float(initial_coherence),
        "parameter_values": list(GAMMA_VALUES),
        "results": rows,
        "interpretation": (
            "Phase-flip usa fator (1 - 2p); phase-damping usa "
            "sqrt(1 - gamma). Os parâmetros não são intercambiáveis."
        ),
        "limitations": [
            "Simulação matemática em computador clássico; não é experimento físico.",
            "Estado de Bell ideal de dois qubits; não representa hardware real.",
            "A coerência observada é o módulo do elemento rho[0][3].",
            "Não inferir taxas ou propriedades de materiais reais destes valores.",
        ],
    }


def main() -> None:
    output = Path(__file__).parent / "results" / "decoherence_sweep.json"
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(
        json.dumps(run_decoherence_sweep(), ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    print(f"Resultado demonstrativo salvo em {output}")


if __name__ == "__main__":
    main()
