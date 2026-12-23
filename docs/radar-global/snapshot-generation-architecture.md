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

## Isolamento obrigatório para validação remota

A auditoria da Cloudflare confirmou que o Worker `radar-global-collector-dev` usa o binding `DB` para o D1 `radar-global-dev` e possui cinco Cron schedules ativos. Portanto, esse par Worker/D1 é protegido e não pode ser alvo de teste concorrente, migration experimental ou escrita de validação.

A consulta individual do D1 informou nove tabelas. O campo `num_tables` da listagem geral não deve ser usado como prova de quantidade: a especificação atual da API da Cloudflare marca esse campo como depreciado e impreciso.

O ambiente remoto de validação deve ser provisionado separadamente, com estas identidades reservadas:

- D1 exclusivo: `radar-global-validation`.
- Worker exclusivo: `radar-global-validation-worker`.
- O Worker de validação deve ter somente um binding de recurso: D1 chamado `DB`, apontando para o UUID do D1 exclusivo. Não deve ter bindings adicionais de D1, KV, Queue, R2, Service ou outros recursos.
- O Worker de validação deve ter zero Cron schedules.
- O Worker de validação não pode possuir service binding para `radar-global-collector-dev`.
- O UUID do D1 de validação deve ser diferente do UUID protegido de `radar-global-dev`.
- Metadados ausentes, incompletos ou divergentes bloqueiam a validação; não são interpretados como isolamento.

### Preflight remoto somente de leitura

O script `services/radar-global-collector/scripts/verify-isolated-cloudflare-target.mjs` consulta somente os endpoints GET da Cloudflare para o D1, os bindings do Worker e seus schedules. Ele não cria recursos, não aplica SQL, não executa migrations e não grava dados. O resultado só é `PASS` quando todas as condições acima são comprovadas; caso contrário, retorna `BLOCKED`.

Execução manual, após provisionar os dois recursos isolados e obter um token de API com permissões somente de leitura:

```bash
CLOUDFLARE_ACCOUNT_ID=... \
CLOUDFLARE_API_TOKEN=... \
RADAR_GLOBAL_PROTECTED_D1_ID=... \
RADAR_GLOBAL_VALIDATION_D1_ID=... \
node services/radar-global-collector/scripts/verify-isolated-cloudflare-target.mjs
```

O script exige os dois UUIDs explicitamente e interrompe a execução quando são iguais. O token não deve ser salvo no repositório nem impresso nos logs. A suíte de unidade também testa cenários de banco compartilhado, binding incorreto, metadata ausente, service binding para o coletor protegido e Cron ativo.

**Limite da evidência:** um preflight aprovado comprova a separação de configuração observada pela API; não prova concorrência real no D1. A prova concorrente ainda exigirá operações reais no D1 isolado, observação dos resultados e verificação de integridade, após autorização específica para as gravações nesse ambiente de teste.

## Integração ainda pendente

O coletor atual e os endpoints ainda usam `observations_current`. Este protótipo não altera esses caminhos. Antes de integrar:
- definir a regra de `cycle_key` para reunir as quatro regiões executadas em horários diferentes;
- validar o manifesto e as combinações esperadas contra o catálogo de regiões/indicadores;
- adaptar a consolidação diária para validar e promover somente uma geração global completa;
- migrar leituras da API para a geração apontada por `snapshot_active`;
- provisionar o D1 e o Worker remotos exclusivos de validação e obter um preflight `PASS`;
- testar concorrência, repetição, falha entre lotes, reprocessamento e recuperação com D1 isolado;
- obter autorização específica antes de executar qualquer migration ou teste com gravação remota.

**Critério de aceite:** uma geração incompleta ou inválida nunca altera o ponteiro ativo; uma geração integralmente validada só é promovida se o ponteiro anterior ainda for o esperado; a geração anterior permanece recuperável. Nenhum teste remoto é executado sem comprovação de isolamento.


## Recuperação de escritor abandonado — bloqueio obrigatório

**Implementação em revisão na PR #10:** foi adicionado `writer_token` único por tentativa. A reivindicação da região grava um token novo por compare-and-swap; cada INSERT de staging só ocorre se o token ainda for o proprietário atual; finalização e marcação de falha também exigem o mesmo token e o invalidam ao concluir. A função `recoverAbandonedSnapshotRegion` invalida o token esperado por compare-and-swap e registra hash do token, motivo e horário em `snapshot_recovery_history`, no mesmo batch. Um token divergente não pode recuperar nem criar evento de auditoria. A implementação ainda depende da CI e de validação em D1 isolado; não é autorização para executar recuperação em produção ou aplicar a migration em banco protegido.

Até que a implementação seja aprovada pela CI e testada em D1 comprovadamente isolado:

1. Interromper o fluxo de validação da geração afetada e manter o ponteiro ativo inalterado.
2. Preservar todas as linhas staged e os metadados da tentativa; não apagar, sobrescrever nem reinicializar a região.
3. Registrar no PR/registro operacional o `generation_id`, `region_id`, `source_run_id`, horário observado, erro e evidências disponíveis da interrupção.
4. Não executar UPDATE manual para mudar `writing` para `failed` nem chamar novamente `stageSnapshotRegion` enquanto o estado continuar `writing`. Após CI aprovada e confirmação de D1 exclusivo, a recuperação deve ocorrer exclusivamente por `recoverAbandonedSnapshotRegion`, com o token atualmente registrado obtido por procedimento autorizado e evidência de que o processo antigo foi interrompido.
5. Classificar a geração como bloqueada até a recuperação CAS ser executada e seu evento de auditoria ser confirmado. A nova tentativa deve usar token novo; o escritor anterior permanece incapaz de gravar ou finalizar.
6. Depois da implementação, testar que um escritor antigo, mesmo que volte a executar após a recuperação, não consegue inserir lotes nem finalizar; testar também duas recuperações concorrentes, conteúdo divergente, falha entre lotes e preservação do ponteiro/histórico.

**Critério de saída do bloqueio:** evidência automatizada de que cada gravação e finalização valida o token de fencing atual; testes reproduzíveis de escritor obsoleto, token divergente, recuperação concorrente e falha entre lotes aprovados; registro auditável confirmado na mesma transação. Até lá, manter a geração bloqueada é o único comportamento seguro.
