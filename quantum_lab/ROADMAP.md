# Roteiro de evolução — laboratório quântico e escala atômica

Este roteiro mantém o projeto no escopo civil, pacífico, científico e educativo. Cada etapa deve ser pequena, reproduzível e revisada antes de ser considerada concluída.

## Estado atual

- Simulação clássica de estados quânticos pequenos.
- Canais didáticos phase-flip e phase-damping.
- Modelos de decoerência com varreduras determinísticas e saída JSON.
- Modelo unidimensional toy de potencial de Lennard-Jones, em unidades reduzidas.
- Cadeia harmônica clássica 1D com frequências e perfis ortonormais dos modos normais para extremidades fixas.
- Testes automatizados para invariantes dos canais, reprodutibilidade, parâmetros inválidos, normalização, ortogonalidade e equação discreta dos modos harmônicos.
- GitHub Actions executa a suíte Python e valida páginas, links, acessibilidade básica e JavaScript.

## Próximas etapas

### 1. Qualidade numérica e testes
- Manter testes de hermiticidade, traço unitário e positividade numérica das matrizes densidade.
- Cobrir entradas inválidas: parâmetros fora de [0, 1], índices de qubit inválidos e dimensões incompatíveis.
- Definir tolerâncias numéricas explícitas e testar estados de fronteira.
- Registrar versão do Python e comando de reprodução nas saídas.
- Acrescentar casos de sensibilidade numérica e escalabilidade apenas em tamanhos pequenos e seguros.

### 2. Transparência dos resultados
- Exibir em cada resultado: modelo, parâmetros, unidades, método, versão e limitações.
- Distinguir claramente resultado analítico, simulação numérica e dado experimental.
- Não apresentar saídas toy como previsões de materiais reais.
- Manter exemplos e resultados versionados e reproduzíveis.

### 3. Escala atômica — caminho educacional
- Documentar unidades reduzidas e forma do potencial de Lennard-Jones.
- Comparar os modos harmônicos analíticos com uma solução matricial independente para pequenos N.
- Acrescentar exemplos pequenos de sensibilidade a parâmetros, sem extrapolar para materiais reais.
- Antes de qualquer comparação com dados publicados, registrar referência, condições e unidades e criar testes independentes.
- Não alegar equivalência com DFT, dinâmica molecular validada ou caracterização experimental.

### 4. Interface e acessibilidade
- Manter o painel responsivo, navegável por teclado e com contraste legível.
- Oferecer links para código, dados, testes e documentação.
- Identificar sempre o que é simulado e o que ainda não foi validado.
- Conferir a navegação visual em celular e computador antes de integrar à versão principal.

## Critérios para aceitar uma melhoria

1. O código tem testes reproduzíveis.
2. Os limites do modelo estão descritos.
3. Não há alegações físicas sem fonte e validação.
4. A mudança fica em branch de desenvolvimento e passa por revisão antes de integrar a versão principal.

## Fora do escopo

Aplicações militares, orientação de armamentos, desenvolvimento de armas ou otimização de capacidades destrutivas. O laboratório é exclusivamente civil, pacífico e educativo.
