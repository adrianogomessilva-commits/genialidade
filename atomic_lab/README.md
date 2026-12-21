# Cadeia harmônica 1D — laboratório atômico didático

Este módulo implementa um modelo **clássico** de pequenas oscilações: N sítios móveis de massa igual m, conectados por molas idênticas de constante k, com apoios fixos nas duas extremidades.

O modelo é útil para estudar modos normais, ortogonalidade e relações entre massa, rigidez e frequência. Não representa a estrutura eletrônica de átomos, não simula um material real e não inclui temperatura, defeitos, interações de longo alcance nem efeitos quânticos.

## Grandezas calculadas

Para cada modo r = 1, ..., N, a frequência angular é:

```text
omega_r = 2 * sqrt(k / m) * sin(r * pi / (2 * (N + 1)))
```

O deslocamento normalizado no sítio j é:

```text
phi[j, r] = sqrt(2 / (N + 1)) * sin(r * pi * j / (N + 1))
```

com j = 1, ..., N. Os apoios fixos satisfazem phi[0, r] = phi[N + 1, r] = 0.

Os perfis são ortonormais:
- a soma dos quadrados dos deslocamentos em cada modo é 1;
- o produto interno entre dois modos diferentes é 0.

## Validação matricial independente

Além da fórmula analítica, os testes montam a matriz dinâmica tridiagonal D = M⁻¹K do modelo com extremidades fixas:

```text
D[i, i]     =  2 * k / m
D[i, i + 1] = -k / m
D[i, i - 1] = -k / m
```

Uma implementação de referência do método iterativo de Jacobi, mantida somente nos testes, calcula os autovalores dessa matriz sem reutilizar a fórmula fechada. Os autovalores numéricos são comparados com omega_r² para N de 1 a 8 e três combinações positivas de k e m (24 combinações).

Essa comparação testa a consistência interna do modelo matemático. Não é uma medição, não valida um material real e não substitui revisão independente.

## Reproduzir

Na raiz do repositório:

```bash
python - <<'PY'
from atomic_lab.harmonic_chain import normal_mode_frequencies, normal_mode_shapes

n = 5
frequencies = normal_mode_frequencies(n, spring_constant=2.0, mass=1.5)
shapes = normal_mode_shapes(n)

for index, (frequency, shape) in enumerate(zip(frequencies, shapes), start=1):
    print(f"Modo {index}: omega={frequency:.6f}; perfil={shape}")
PY

python -m unittest discover -s tests -v
```

## Limites de interpretação

- k e m devem ser positivos e finitos; os cálculos rejeitam entradas inválidas.
- As frequências são angulares e dependem das unidades escolhidas para k e m.
- O modelo é analítico e determinístico; os testes validam a implementação matemática, não uma medição física.
- Não extrapolar os resultados para propriedades de materiais reais sem modelo apropriado, dados documentados e validação independente.

Pesquisa exclusivamente civil, pacífica e educativa.
