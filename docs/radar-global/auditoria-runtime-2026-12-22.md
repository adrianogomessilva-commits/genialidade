# RADAR GLOBAL — Auditoria de runtime e persistência (22/12/2026)

**Natureza:** registro técnico de auditoria somente leitura.  
**Objetivo:** separar o código versionado, o Worker ativo e os registros persistidos, sem inferir resultados econômicos a partir de falhas técnicas.

## 1. Escopo e preservação

A verificação foi limitada a leituras de GitHub e da API do provedor, além de consultas SQL `SELECT` no banco de desenvolvimento.

Nesta auditoria:
- nenhuma coleta manual foi disparada;
- nenhuma instrução de escrita foi enviada ao D1;
- nenhum Cron Trigger foi criado, alterado ou removido;
- nenhum deployment do Worker foi realizado;
- nenhum merge em `main` foi realizado;
- o PR #8 permaneceu aberto e em rascunho.

As consultas SQL retornaram `rowsWritten = 0`. Os registros descritos abaixo já existiam no banco no momento da leitura.

## 2. Estado do repositório e CI

- PR: #8 — `RADAR GLOBAL: ALL TIME, ZERO TRUST e prevenção de danos`.
- Estado: aberto, draft, não mesclado.
- Head examinado: `e1ed28a7bd39ceb5773ee006955e2519003a836b`.
- GitHub Actions: execução #289 concluída com sucesso; todas as etapas do job de validação foram concluídas sem falha.

A aprovação do CI valida o commit testado. Ela não comprova que o Worker ativo executa exatamente o mesmo código nem que uma coleta econômica foi concluída.

## 3. Diferença entre a branch e o Worker ativo

A leitura do Worker `radar-global-collector-dev` identificou a versão 12, implantada em `2026-12-21T21:43:55.335775Z`.

Há divergência material entre o código da branch do PR e o código recuperado do Worker ativo:

| Item | Branch do PR | Worker ativo |
|---|---|---|
| Mapeamento das rotinas | Ásia, Europa, Américas e consolidação | Ásia, Europa, Estados Unidos, Brasil e consolidação |
| Cron das Américas/Brasil | `0 14 * * *` executa as duas regiões juntas | `0 14 * * *` mapeia Estados Unidos e `0 18 * * *` mapeia Brasil |
| Limite do Retry-After | até 2 segundos | até 30 segundos |
| Normalização de valor vazio | `Number("")` pode resultar em zero | string vazia é rejeitada como valor não numérico |

O Worker ativo também contém rotinas de normalização de filtros e paginação que não aparecem na versão correspondente da branch examinada.

A configuração remota contém cinco horários: `0 6`, `0 10`, `0 14`, `0 18` e `0 22` UTC. O horário `0 18 * * *` aparece com criação em `2026-12-21T21:19:12.557379Z`. A documentação de ingestão e o catálogo versionado no PR ainda descrevem quatro horários.

**Conclusão técnica:** a branch do PR não é, neste momento, uma representação completa do código e do agendamento do Worker ativo. Mesclar ou implantar a branch sem reconciliar essa diferença poderia substituir comportamentos que já existem no runtime. Nenhuma sincronização ou alteração operacional foi feita nesta auditoria.

## 4. Estado efetivamente persistido no D1

A leitura do banco `radar-global-dev` identificou nove tabelas e os seguintes registros:

- `source_runs`: três tentativas, todas classificadas como `failed`.
- `observations_current`: zero observações.
- `observation_versions`: zero versões históricas de observações.
- `daily_reports`: um relatório.
- `daily_report_versions`: uma versão de relatório.

### 4.1 Tentativas do dia 22/12

| Região | Horário agendado (UTC) | Resultado registrado |
|---|---:|---|
| Ásia | 06:00 | Falha; mensagem registra HTTP 502 |
| Europa | 10:00 | Falha; fonte retornou zero registros para o escopo esperado |
| Estados Unidos | 14:00 | Falha; fonte retornou zero registros para o escopo esperado |

Nas três linhas, a coluna `http_status` está nula. No caso da Ásia, a mensagem de erro contém o código 502, mas o campo estruturado não o preservou.

Esse comportamento aponta uma lacuna de instrumentação no caminho de exceção: os metadados da resposta obtidos dentro da função de busca não chegam à gravação do registro de execução quando a função lança erro antes de retornar.

### 4.2 Relatório existente

O único relatório persistido refere-se a **21/12/2026**, gerado em `2026-12-21T22:00:57.772Z`, com estado `unavailable`. Ele informa zero linhas recebidas e foi gerado antes das três tentativas registradas em 22/12. Portanto, não deve ser apresentado como consolidação dessas tentativas posteriores.

## 5. Interpretação e limites

O estado observado é de falha técnica de coleta e ausência de observações econômicas persistidas. Não há base, neste conjunto de dados, para afirmar crise, normalidade, agravamento, recuperação ou qualquer relação causal econômica.

Uma execução do CI aprovada, uma prévia de Pages, uma versão implantada do Worker e uma coleta econômica bem-sucedida são eventos distintos e devem continuar sendo relatados separadamente.

## 6. Próximas melhorias de engenharia

1. Reconciliar o código versionado com o Worker ativo, incluindo mapeamento regional, horários e regras de retentativa.
2. Adicionar teste de paridade para impedir que catálogo, handler e documentação descrevam Cron diferentes.
3. Preservar `http_status`, cabeçalhos disponíveis e contagem de registros obtidos também quando a coleta falhar.
4. Distinguir registros recebidos da fonte de registros efetivamente persistidos, para que `failed`, `partial` e `success` sejam auditáveis sem ambiguidade.
5. Acrescentar testes para valores vazios, respostas HTTP não bem-sucedidas, paginação interrompida e isolamento entre regiões.
6. Repetir a revisão do PR após os testes. Qualquer escrita isolada no D1, alteração de Cron e deployment deve continuar dependendo de autorização própria e separada.

**Regra de método:** primeiro a evidência; depois a análise; só então a conclusão. Falha de infraestrutura não é crise econômica. Observação não é conclusão. Hipótese não é fato.
