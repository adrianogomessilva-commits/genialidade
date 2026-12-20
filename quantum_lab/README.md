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

## Estudar um modelo simples de ruído de fase

O arquivo `quantum_noise.py` acrescenta uma representação por matriz densidade e o canal matemático phase-flip:
`rho' = (1-p)rho + p Z rho Z`.

- `p = 0`: nenhum erro de fase neste modelo.
- `p = 0.5`: as coerências entre os subespaços 0 e 1 do qubit escolhido são anuladas.
- O traço da matriz é preservado.

Esse canal é uma idealização didática. Não modela todos os ruídos, não simula um dispositivo real e não deve ser interpretado como caracterização experimental.

## Limitações e uso responsável

- O vetor de estado e a matriz densidade crescem exponencialmente com o número de qubits.
- As portas são ideais; o canal incluído representa apenas um tipo específico de ruído.
- Resultados são calculados em computador clássico e servem para aprendizagem e validação de conceitos.
- Projeto exclusivamente civil, pacífico e educativo.
