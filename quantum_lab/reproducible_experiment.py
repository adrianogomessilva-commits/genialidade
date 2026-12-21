"""Experimento determinístico simples para comparar configurações 1D."""
from __future__ import annotations

import json
from pathlib import Path

from .materials import lennard_jones_energy


def run_experiment(output: str | Path = "quantum_lab/results/material_scan.json") -> dict:
    """Calcula energias de três espaçamentos e grava parâmetros e resultados."""
    spacings = (0.95, 1.0, 1.1)
    rows = [
        {"spacing_reduced": spacing,
         "positions_reduced": [0.0, spacing, 2.0 * spacing],
         "energy_reduced": lennard_jones_energy(
             [0.0, spacing, 2.0 * spacing], epsilon=1.0, sigma=1.0, cutoff=3.0
         )}
        for spacing in spacings
    ]
    result = {
        "experiment": "toy_lennard_jones_1d",
        "version": 1,
        "units": "reduced",
        "model": "pairwise Lennard-Jones, 1D, finite cutoff",
        "parameters": {"epsilon": 1.0, "sigma": 1.0, "cutoff": 3.0},
        "results": rows,
        "limitations": [
            "modelo didático unidimensional",
            "não representa um material real nem inclui temperatura",
            "não é DFT nem dinâmica molecular validada",
            "não usar como previsão experimental ou projeto de engenharia"
        ]
    }
    path = Path(output)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(result, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    return result


if __name__ == "__main__":
    data = run_experiment()
    print(json.dumps(data, indent=2, ensure_ascii=False))
