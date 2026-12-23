# RADAR GLOBAL — coleta histórica e operação Cloudflare

**Estado:** Worker de desenvolvimento implantado; D1 de desenvolvimento ligado aos Cron Triggers ativos. **Não é ambiente isolado para testes remotos de migrations.**  
**Revalidação de runtime:** 22/12/2026.

## Fonte e escopo

Primeira fonte: API v2 do World Bank para World Development Indicators (WDI). A API pública não exige chave. O catálogo WDI indica licença CC BY 4.0; a atribuição do provedor original por indicador é preservada.

Indicadores anuais:
- `NY.GDP.MKTP.KD.ZG`: crescimento do PIB real;
- `FP.CPI.TOTL.ZG`: inflação ao consumidor;
- `SL.UEM.TOTL.ZS`: desemprego estimado pela ILO.

Cobertura piloto:
- Ásia: China, Índia, Indonésia, Japão, Coreia do Sul e Singapura;
- Europa: Alemanha, França, Reino Unido, Itália, Espanha e Países Baixos;
- Estados Unidos;
- Brasil.

As amostras não representam a totalidade dos continentes. A frequência é anual; a coleta diária atualiza a cópia e detecta revisões, mas não transforma as séries em indicadores intradiários. Não inclui bolsa, preços de ativos, câmbio em tempo real ou criptoativos.

## Histórico e integridade

D1 mantém catálogo de fontes, regiões e indicadores; tentativas de coleta; observações correntes; histórico de versões escrito por triggers SQL quando a resposta da fonte muda; e consolidações diárias.

Um valor nulo publicado pela fonte é guardado como `not_available`, com justificativa. Ausência de valor não vira zero e nenhuma lacuna é preenchida por estimativa silenciosa.

## Runtime Cloudflare verificado

O Worker `radar-global-collector-dev` está ligado ao D1 `radar-global-dev` pelo binding `DB`. O Worker tem Cron Triggers ativos. Portanto, embora seja um recurso de desenvolvimento, o D1 recebe atividade automatizada e **não deve ser tratado como banco isolado para validação de migrations**.

Os cinco horários observados no runtime são UTC:
- `0 6 * * *`: Ásia (03:00 em Brasília);
- `0 10 * * *`: Europa (07:00 em Brasília);
- `0 14 * * *`: Estados Unidos (11:00 em Brasília);
- `0 18 * * *`: Brasil (15:00 em Brasília);
- `0 22 * * *`: consolidação diária (19:00 em Brasília).

Essa configuração corrige uma divergência da documentação anterior, que descrevia quatro horários e agrupava Estados Unidos e Brasil no mesmo horário. A configuração foi apenas consultada; nenhum Cron foi alterado.

## Estado de coleta observado em 22/12/2026

A leitura somente de leitura do D1 encontrou quatro tentativas no dia: Ásia, Europa, Estados Unidos e Brasil; todas com estado `failed` e zero registros recebidos. A tentativa asiática contém mensagem de erro HTTP 502. Nas quatro tentativas, o campo estruturado `http_status` está nulo; nas outras três, a mensagem informa que a fonte retornou zero registros para o escopo esperado.

O banco tem zero linhas em `observations_current` e zero em `observation_versions`. O relatório mais recente, gerado em `2026-12-22T22:00:58.371Z`, está classificado como `unavailable` e registra quatro falhas. Isso descreve o estado técnico da coleta, não uma conclusão econômica.

## Isolamento e migrations

O esquema observado em `radar-global-dev` já contém:
- as tabelas e os gatilhos de base definidos em `0001_init.sql`;
- a coluna `source_data_last_updated` de `0002_source_data_last_updated.sql`;
- a coluna `daily_reports.version`, a tabela `daily_report_versions` e seus gatilhos de `0003_daily_report_versions.sql`.

Não foi encontrado objeto de histórico de migrations no catálogo SQLite. Assim, a estrutura atual pode ser comparada aos arquivos, mas a data, a ordem e a operação que os aplicou não podem ser comprovadas pelo banco. As migrations 0002 e 0003 adicionam colunas que já existem nesse D1 e não devem ser reaplicadas nele.

Na listagem de recursos não foi identificado um D1 chamado `radar-global-validation`. Outro banco com nome de projeto distinto não foi presumido como ambiente de validação e não foi utilizado. A criação ou seleção de um D1 exclusivo de validação, sem Cron ativo e com dados sintéticos, exige autorização específica antes de qualquer escrita.

## Escrita atômica por região — código no PR, ainda não implantado

A branch em revisão agora mapeia os cinco horários observados no runtime para jobs independentes: Ásia, Europa, Estados Unidos, Brasil e consolidação. O Worker implantado não foi atualizado; essa mudança existe somente no código do PR.

Para cada região, o código em revisão prepara todas as alterações de observações e inclui a atualização de `source_runs` para `success` na mesma chamada `DB.batch()`. O projeto limita essa unidade a 2.000 instruções. Se o limite for excedido, nenhuma chamada de escrita é enviada. Como o D1 executa uma chamada `batch()` em uma transação SQLite única, uma falha em qualquer instrução reverte todas as instruções daquele lote. O caminho de falha registra `failed` separadamente e zera os contadores de versões persistidas.

O normalizador também rejeita strings vazias, strings compostas apenas por espaços e tipos não numéricos não suportados; não usa coerção implícita que transforme ausência em zero. Valores nulos explicitamente retornados pela fonte continuam como `not_available`. A atomicidade é por região, não uma transação global entre todas as regiões. O registro inicial `running` é criado antes da coleta; o marcador `success` e as observações só são confirmados juntos. Se a confirmação da chamada ficar ambígua, o código consulta o estado de `source_runs` antes de tentar marcar a execução como falha.

O contrato é baseado na documentação oficial de [D1 Database — batch()](https://developers.cloudflare.com/d1/worker-api/d1-database/#batch). Os novos testes usam respostas sintéticas e um D1 simulado para verificar que todo o conjunto é enviado em uma única chamada, que o marcador de sucesso pertence ao mesmo lote e que snapshots acima do limite são recusados antes da escrita. Esses testes não substituem a validação remota em D1 isolado.

## Resiliência e instrumentação — pendências

- Preservar o código HTTP estruturado também quando a função de coleta lança uma exceção; hoje a mensagem pode conter 502 enquanto `http_status` permanece nulo.
- Distinguir registros recebidos da fonte, registros aceitos após validação e registros efetivamente persistidos.
- Investigar por que as três regiões retornaram zero registros para o escopo esperado, sem presumir se a causa é filtro, paginação, contrato da API ou indisponibilidade.
- Reconciliar o código versionado, a configuração do Worker e esta documentação antes de qualquer merge ou deployment.
- Manter estados `failed`, `partial` e `success` distintos e demonstráveis.

## API somente leitura

- `GET /health`
- `GET /api/regions`
- `GET /api/status`
- `GET /api/series?region=asia&country=CHN&indicator=NY.GDP.MKTP.KD.ZG`
- `GET /api/versions?region=asia&country=CHN&indicator=NY.GDP.MKTP.KD.ZG`
- `GET /api/report/latest`
- `GET /api/report/versions?date=AAAA-MM-DD`

A API pública não oferece gravação. As rotinas agendadas do Worker são o caminho operacional de escrita; por isso o D1 ligado a elas não é o alvo correto para um teste remoto isolado.

## Limites

WDI é anual e não cobre índices de bolsa, cotações intradiárias, câmbio em tempo real nem criptoativos. Não existe score global, probabilidade de crise ou limiar econômico aprovado. A consolidação é operacional e descritiva, não uma conclusão causal nem recomendação de investimento. Notificações externas não estão ativadas.

Referências:
- https://datahelpdesk.worldbank.org/knowledgebase/articles/889392
- https://datacatalog.worldbank.org/search/dataset/0037712/world-development-indicators
- https://creativecommons.org/licenses/by/4.0/
- https://developers.cloudflare.com/d1/worker-api/
- https://developers.cloudflare.com/workers/configuration/cron-triggers/
