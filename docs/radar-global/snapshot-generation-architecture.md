# RADAR GLOBAL — snapshots por geração

**Estado:** protótipo de arquitetura em branch de revisão; não conectado ao Worker ativo.  
**Escopo:** staging separado, validação integral e promoção por ponteiro.  
**Operação remota:** nenhuma migration foi aplicada; nenhum D1, Cron, Worker ou dado de produção foi alterado.

## Objetivo

Uma coleta regional não deve substituir imediatamente o conjunto atualmente publicado. O sistema precisa montar uma geração candidata em área separada, validar o conjunto completo e só então trocar o ponteiro da geração ativa.

## Modelo

- `snapshot_generations`: manifesto global, ciclo, estado e hash agregado.
- `snapshot_region_runs`: resultado de cada região esperada, execução de origem, contagens e hash regional.
- `snapshot_staging`: observações candidatas identificadas por `generation_id`; não é consultada como dado ativo.
- `snapshot_active`: ponteiro singleton para a última geração promovida.
- `snapshot_promotion_history`: histórico de cada troca do ponteiro e da geração anterior.

Estados da geração: `staging` → `validated` → `promoted`; qualquer falha de validação pode terminar em `failed`. O estado da região é independente: `staging` → `writing` → `success`; falhas terminam em `failed`.

## Fluxo proposto

1. Criar um manifesto com `generation_id`, `cycle_key`, lista fechada de regiões esperadas e identificadores das execuções regionais.
2. Cada região adquire o estado `writing` por compare-and-swap antes de gravar somente em `snapshot_staging`. A escrita é segmentada em lotes limitados; uma falha deixa a região `failed` e a geração não promovível.
3. A região só recebe estado `success` quando todas as linhas esperadas foram gravadas e a cobertura país/indicador corresponde ao manifesto. O hash de intenção é persistido antes do primeiro lote. Repetição idêntica após conclusão retorna sucesso idempotente sem novas escritas; após falha parcial, a retomada só insere linhas ausentes quando o hash integral e cada linha já persistida correspondem exatamente à tentativa original. Conteúdo divergente é recusado.
4. A validação global exige todas as regiões, igualdade entre contagens esperadas e staged, cobertura completa e hashes SHA-256 válidos.
5. A promoção exige estado `validated` e comparação otimista do ponteiro anterior (`expectedActiveGenerationId`). O ponteiro, estado promovido e histórico são gravados em um único `D1.batch()`.
6. Se coleta, validação ou promoção falhar, o ponteiro ativo permanece na última geração válida. Gerações anteriores e histórico não são apagados.

## Garantias e limites

- `generation_id` impede misturar linhas de ciclos diferentes.
- A chave primária do staging impede duplicatas para a mesma região, país, indicador e período.
- Valores indisponíveis continuam nulos e exigem justificativa; não são convertidos em zero.
- Hashes detectam alterações no conteúdo staged; não provam que a fonte é verdadeira ou que a interpretação econômica está correta.
- A promoção usa compare-and-swap para impedir que uma geração validada sobreponha silenciosamente um ponteiro que mudou durante a revisão.
- Lotes parciais podem permanecer no staging após falha; como não apontam para `snapshot_active`, não se tornam visíveis como geração ativa. A retomada não apaga nem sobrescreve essas linhas: confere o hash da intenção e a igualdade canônica de cada linha existente antes de inserir somente o restante. Um estado `writing` abandonado não é retomado automaticamente; requer verificação auditada de que o escritor anterior terminou. Conteúdo divergente é rejeitado.
- A cobertura esperada precisa vir do catálogo versionado e da resposta paginada completa da fonte. Um simples HTTP 200 não comprova completude.

## Integração ainda pendente

O coletor atual e os endpoints ainda usam `observations_current`. Este protótipo não altera esses caminhos. Antes de integrar:
- definir a regra de `cycle_key` para reunir as quatro regiões executadas em horários diferentes;
- validar o manifesto e as combinações esperadas contra o catálogo de regiões/indicadores;
- adaptar a consolidação diária para validar e promover somente uma geração global completa;
- migrar leituras da API para a geração apontada por `snapshot_active`;
- testar concorrência, repetição, falha entre lotes, reprocessamento e recuperação com D1 isolado;
- provar a separação do D1 de validação dos Cron ativos e obter autorização específica antes de executar qualquer migration remota.

**Critério de aceite:** uma geração incompleta ou inválida nunca altera o ponteiro ativo; uma geração integralmente validada só é promovida se o ponteiro anterior ainda for o esperado; a geração anterior permanece recuperável.
