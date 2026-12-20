# Laboratório quântico didático — GENIALIDADE

Este módulo apresenta circuitos quânticos pequenos por **simulação clássica**. Ele não controla hardware, não executa experimentos físicos e não demonstra vantagem quântica.

## Requisitos

- Python 3.10 ou superior
- Nenhuma dependência externa

## Executar os testes

Na raiz do repositório:

```bash
python -m unittest discover -s tests -v
```

## Explorar o exemplo de Bell

```bash
python - <<'PY'
from quantum_lab.quantum_basics import bell_state, measurement_probabilities
print("Amplitudes:", bell_state())
print("Probabilidades:", measurement_probabilities(bell_state(), 2))
PY
```

A saída esperada tem probabilidades próximas de 0,5 para |00> e |11>, e zero para |01> e |10>. Isso ilustra correlação em um estado emaranhado ideal.

## Limitações e uso responsável

- O vetor de estado cresce exponencialmente: são necessários (2^n) números complexos para n qubits.
- O simulador considera estados puros e portas ideais; não modela ruído, decoerência nem hardware real.
- Resultados são calculados em computador clássico e servem apenas para aprendizagem e validação de conceitos.
- Projeto exclusivamente civil, pacífico e educativo.
