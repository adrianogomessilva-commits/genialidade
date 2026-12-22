# RADAR GLOBAL — Revalidação de runtime, persistência e migrations

**Data da revalidação:** 22/12/2026  
**Natureza:** auditoria somente leitura.  
**Escopo:** GitHub, GitHub Actions, configurações do Worker e consultas SQL de leitura no D1 de desenvolvimento.

## 1. Preservação

Nesta revalidação:
- nenhuma escrita SQL foi realizada; todas as consultas retornaram `rowsWritten = 0`;
- nenhuma migration foi executada;
- nenhuma coleta manual foi disparada;
- nenhum Cron foi criado, alterado ou removido;
- nenhum Worker foi implantado;
- nenhum merge foi realizado.

## 2. GitHub e CI

O repositório conectado é `adrianogomessilva-commits/genialidade`, com branch padrão `main`.

O PR encontrado para o RADAR GLOBAL é o **PR #8 — “RADAR GLOBAL: ALL TIME, ZERO TRUST e prevenção de danos”**:
- estado: aberto e em rascunho;
- destino: `main`;
- head observado: `b28462704fb8bc8b57cb8e8e57b38bd8bb32f06b`;
- não mesclado.

A execução GitHub Actions **#293** para esse head terminou com `success`. O job de validação concluiu as verificações de páginas, acessibilidade/cabeçalhos, contratos JSON Schema, sintaxe do coletor e testes da lógica de coleta. Isso comprova os testes do commit no CI, não uma coleta real nem equivalência entre branch e Worker implantado.

A consulta direta ao PR #10 retornou 404; a busca atual do repositório identificou o PR #8 como o PR do RADAR GLOBAL. O número do PR deve ser confirmado antes de qualquer referência operacional ao “PR #10”.

## 3. Worker e agendamentos

A leitura da arquitetura Cloudflare identificou o Worker `radar-global-collector-dev`, com deployment ativo e binding `DB` para o D1 `radar-global-dev`.

O runtime mostra cinco Cron Triggers UTC:
- `0 6 * * *`;
- `0 10 * * *`;
- `0 14 * * *`;
- `0 18 * * *`;
- `0 22 * * *`.

A documentação anterior descrevia quatro horários, agrupando Estados Unidos e Brasil às 14:00 UTC. O runtime consultado separa Estados Unidos às 14:00 UTC e Brasil às 18:00 UTC. Nenhuma alteração de agendamento foi feita.

**Conclusão de isolamento:** `radar-global-dev` está ligado a um Worker com agendamentos ativos. Logo, esse D1 não satisfaz o requisito de ambiente isolado dos Cron para um teste controlado de migrations.

## 4. Persistência observada no D1

A inspeção SQL identificou nove tabelas no catálogo SQLite. Os contadores e as linhas consultadas indicaram:

- `source_runs`: quatro tentativas no dia 22/12/2026;
- `observations_current`: zero linhas;
- `observation_versions`: zero linhas;
- `daily_reports`: dois relatórios;
- `daily_report_versions`: duas versões.

As quatro tentativas estavam classificadas como `failed`, com zero registros recebidos e zero novas versões:
- Ásia: mensagem de erro registra HTTP 502;
- Europa: fonte retornou zero registros para o escopo esperado;
- Estados Unidos: fonte retornou zero registros para o escopo esperado;
- Brasil: fonte retornou zero registros para o escopo esperado.

Nas quatro linhas, `http_status` está nulo, inclusive na tentativa asiática cuja mensagem informa 502. Isso revela uma lacuna de instrumentação: o código HTTP não está sendo preservado no campo estruturado em todos os caminhos de falha.

O relatório mais recente é de **22/12/2026**, gerado em `2026-12-22T22:00:58.371Z`, com estado `unavailable`, quatro tentativas falhas e zero registros recebidos. O relatório anterior é de 21/12/2026 e também está `unavailable`.

**Limite de interpretação:** esses dados demonstram falha técnica de coleta e ausência de observações econômicas persistidas. Não demonstram crise, normalidade, agravamento, recuperação ou causalidade econômica.

## 5. Estrutura e rastreabilidade das migrations

O PR #8 contém três arquivos de migration:
- `0001_init.sql`;
- `0002_source_data_last_updated.sql`;
- `0003_daily_report_versions.sql`.

No D1 consultado, foram observados:
- tabelas-base e gatilhos de versionamento de observações compatíveis com a estrutura de `0001_init.sql`;
- coluna `source_runs.source_data_last_updated`, definida em `0002_source_data_last_updated.sql`;
- coluna `daily_reports.version`, tabela `daily_report_versions` e gatilhos de versão, definidos em `0003_daily_report_versions.sql`.

Não foi encontrado objeto cujo nome contenha `migration` no catálogo SQLite. Portanto:
- é possível comprovar que os efeitos estruturais correspondentes estão presentes;
- não é possível provar, pelo banco, quando, em que ordem ou por qual mecanismo foram aplicados;
- as migrations 0002 e 0003 não devem ser reaplicadas em `radar-global-dev`, pois tentariam adicionar colunas que já existem;
- o teste automatizado local em SQLite comprova o comportamento da sequência de scripts em banco temporário, não o histórico remoto.

A listagem Cloudflare não identificou banco denominado `radar-global-validation`. Existe outro D1 com nome de projeto diferente; ele não foi presumido como ambiente de validação e não foi consultado ou alterado.

## 6. Melhorias técnicas prioritárias

1. **Isolamento:** identificar ou criar, mediante autorização, um D1 exclusivo para validação, sem binding a Worker com Cron ativo.
2. **Histórico de migrations:** introduzir controle explícito de identificador e checksum por migration no novo ambiente de validação; não inferir histórico apenas pela presença de colunas.
3. **Pré-verificação:** antes de qualquer aplicação, conferir nome/UUID do D1, ausência de Cron/bindings operacionais, estado inicial, esquema e resultado esperado de cada migration.
4. **Instrumentação:** manter `http_status` e metadados de resposta mesmo quando a coleta termina em exceção.
5. **Diagnóstico de origem:** investigar o retorno vazio das três regiões, com dados sintéticos ou consultas de leitura; não classificar zero registros como sucesso.
6. **Paridade de configuração:** alinhar cron, código versionado, documentação e comportamento do Worker, sem substituir a versão implantada sem revisão.
7. **Atomicidade:** testar falha durante a promoção de snapshot em banco isolado e provar que o último snapshot válido permanece íntegro.

## 7. Próximo portão

O próximo passo permanece condicionado a autorização expressa e específica para preparar o D1 isolado de validação e executar nele a sequência autorizada. A autorização não se estende a `radar-global-dev`, produção, coleta manual, Cron, deployment do Worker ou merge.

**Regra permanente:** primeiro a evidência; depois a análise; só então a conclusão. Falha de infraestrutura não é crise econômica. Observação não é conclusão. Hipótese não é fato.

## 8. Evolução subsequente na branch do PR (não implantada)

Após a fotografia somente leitura acima, o código do PR foi aperfeiçoado, sem alterar o Worker remoto:

- O catálogo passou a mapear separadamente os cinco horários observados: Ásia, Europa, Estados Unidos, Brasil e consolidação. O horário de 14:00 UTC passa a chamar somente Estados Unidos; 18:00 UTC chama somente Brasil.
- A função de coleta passou a preservar `http_status`, ETag, Last-Modified e quantidade de linhas recebidas no objeto de erro. Respostas HTTP 502 e respostas 200 sem registros deixam de perder o status HTTP no caminho de falha.
- As gravações de observações de cada região e o marcador `source_runs.status='success'` passaram a compor uma única chamada `DB.batch()`, limitada pelo projeto a 2.000 instruções. O D1 documenta que uma chamada batch é executada em uma transação e que, se uma instrução falhar, nenhuma alteração do lote é aplicada: https://developers.cloudflare.com/d1/worker-api/d1-database/#batch
- Se o lote exceder o limite configurado, o código recusa a gravação antes de chamar D1. Se a confirmação da operação ficar ambígua, o código consulta o estado persistido antes de registrar falha.
- Foram adicionados testes sintéticos para mapeamento dos Cron, preservação do status HTTP, resposta vazia da fonte, lote atômico único, falha de lote e recusa prévia de lote acima do limite.

Essas alterações estão somente na branch `docs/radar-global-risco-ia-controle` do PR #8. O Worker implantado e os cinco Cron remotos não foram alterados. O D1 `radar-global-dev` não foi escrito nem utilizado para validar esse código. A execução CI correspondente ao último commit precisa concluir antes de considerar esses testes aprovados.

