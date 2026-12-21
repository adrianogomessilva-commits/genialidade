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


## Decoerência e modelos de materiais — etapa seguinte

O módulo `quantum_noise.py` contém o canal didático phase-flip em matrizes densidade. Ele ilustra como coerências fora da diagonal podem diminuir; não descreve todos os mecanismos físicos de decoerência.

O módulo `materials.py` contém um exemplo **toy** unidimensional do potencial de Lennard-Jones em unidades reduzidas. É útil para testar código e discutir energia de interação entre pares, mas não representa um material real, não inclui temperatura, estrutura eletrônica ou condições de contorno periódicas e não substitui DFT ou dinâmica molecular validada.

### Reproduzir o experimento demonstrativo

Na raiz do repositório:

```bash
python -m quantum_lab.reproducible_experiment
python -m unittest discover -s tests -v
```

O script grava `quantum_lab/results/material_scan.json`, incluindo parâmetros, valores calculados e limitações. A execução é determinística. O arquivo versionado em `results/` é um exemplo de saída; para reproduzir, execute o comando no ambiente local.

### Painel científico

Abra `quantum_lab/dashboard.html` em um navegador. O painel apresenta o estado dos modelos, caminhos dos códigos e limites de validade. Ele é estático e não coleta dados nem se conecta a equipamentos.

### Critérios de interpretação

- Resultados do simulador quântico e do potencial toy são computacionais, não medições físicas.
- Não extrapolar o modelo 1D para propriedades de materiais reais.
- Qualquer comparação científica futura deverá citar método, versão, conjunto de dados, unidades e referências.
- Validação física exige laboratório apropriado, profissionais qualificados e revisão independente.


### Decoerência por amortecimento de fase

Além do canal phase-flip, `quantum_noise.py` agora inclui `apply_phase_damping`, um canal de amortecimento de fase descrito por operadores de Kraus. Na convenção adotada, as coerências entre estados que diferem no qubit alvo são multiplicadas por `sqrt(1 - gamma)`.

- `gamma = 0`: estado inalterado.
- `gamma = 1`: coerências associadas ao qubit alvo são eliminadas.
- O canal preserva o traço e, pela construção de Kraus, é completamente positivo.

Este parâmetro é um controle matemático idealizado, não uma taxa experimental medida. Não confundir phase-flip com phase-damping: são canais diferentes e suas parametrizações não são intercambiáveis.


### Comparação reproduzível dos canais de decoerência

O módulo `decoherence_sweep.py` compara phase-flip e phase-damping no estado de Bell ideal, usando cinco valores de parâmetro entre 0 e 1. Para cada valor, registra o módulo da coerência `rho[0][3]` e o traço da matriz.

Execute na raiz do repositório:

```bash
python -m quantum_lab.decoherence_sweep
python -m unittest discover -s tests -v
```

A saída é gravada em `quantum_lab/results/decoherence_sweep.json`. O arquivo versionado é uma tabela demonstrativa calculada pelas expressões analíticas do modelo. No phase-flip, o módulo da coerência pode voltar a crescer após o parâmetro 0,5 porque o fator muda de sinal; isso não significa recuperação espontânea de coerência em um sistema físico. Os parâmetros dos dois canais não são intercambiáveis.

A varredura é pequena e determinística. Ela valida o comportamento do código, não valida um material, dispositivo ou processo físico.
