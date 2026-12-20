# Roteiro de evolução — laboratório quântico e escala atômica

Este roteiro mantém o projeto no escopo civil, pacífico, científico e educativo. Cada etapa deve ser pequena, reproduzível e revisada antes de ser considerada concluída.

## Estado atual

- Simulação clássica de estados quânticos pequenos.
- Canais didáticos phase-flip e phase-damping.
- Varredura determinística de decoerência com saída JSON.
- Modelo unidimensional toy de potencial de Lennard-Jones.
- Testes automatizados para propriedades básicas dos canais e resultados.

## Próximas etapas

### 1. Qualidade numérica e testes
- Verificar hermiticidade, traço unitário e positividade numérica das matrizes densidade.
- Cobrir entradas inválidas: parâmetros fora de [0, 1], índices de qubit inválidos e dimensões incompatíveis.
- Definir tolerâncias numéricas explícitas e testar estados de fronteira.
- Registrar versão do Python e comando de reprodução nas saídas.

### 2. Transparência dos resultados
- Exibir em cada resultado: modelo, parâmetros, unidades, método, versão e limitações.
- Distinguir claramente resultado analítico, simulação numérica e dado experimental.
- Não apresentar saídas toy como previsões de materiais reais.

### 3. Escala atômica — caminho educacional
- Documentar unidades reduzidas e forma do potencial de Lennard-Jones.
- Acrescentar exemplos pequenos de sensibilidade a parâmetros, sem extrapolar para materiais reais.
- Antes de qualquer comparação com dados publicados, registrar referência, condições e unidades e criar testes independentes.
- Não alegar equivalência com DFT, dinâmica molecular validada ou caracterização experimental.

### 4. Interface e acessibilidade
- Manter o painel responsivo, navegável por teclado e com contraste legível.
- Oferecer links para código, dados, testes e documentação.
- Identificar sempre o que é simulado e o que ainda não foi validado.

## Critérios para aceitar uma melhoria

1. O código tem testes reproduzíveis.
2. Os limites do modelo estão descritos.
3. Não há alegações físicas sem fonte e validação.
4. A mudança fica em branch de desenvolvimento e passa por revisão antes de integrar a versão principal.

## Fora do escopo

Aplicações militares, orientação de armamentos, desenvolvimento de armas ou otimização de capacidades destrutivas. O laboratório é exclusivamente civil, pacífico e educativo.
