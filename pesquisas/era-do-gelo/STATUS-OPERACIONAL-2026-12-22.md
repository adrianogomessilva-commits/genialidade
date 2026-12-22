# Estado operacional do RADAR GLOBAL — 22/12/2026

O RADAR GLOBAL continua sendo uma pesquisa independente da GENIALIDADE, com quatro recortes regionais: Ásia, Europa, Estados Unidos e Brasil.

## Situação técnica verificada

A auditoria direta do Cloudflare D1 `radar-global-dev`, em 22/12/2026 às 04:09 BRT, confirmou:

- Uma execução regional registrada para a Ásia, com estado `failed`.
- Mensagem da fonte: HTTP 502 do Banco Mundial.
- Campo `source_runs.http_status` ainda nulo, defeito de registro identificado.
- Zero linhas em `observations_current` e zero em `observation_versions`.
- Uma linha em `daily_reports` e uma em `daily_report_versions`; esses registros não comprovam coleta regional bem-sucedida.
- Worker de desenvolvimento implantado em versão anterior; a correção do registro HTTP ainda não foi implantada.

O código do coletor foi recuperado e versionado. A correção de propagação do status HTTP foi preparada e versionada no código, mas ainda depende de implantação no Worker e validação operacional.

## Limites operacionais

Nenhuma nova coleta foi executada nesta atualização. Nenhum deployment foi realizado e nenhum agendamento foi alterado. Os cinco cron triggers existentes permanecem configurados, mas sua configuração não demonstra execução bem-sucedida nas quatro regiões.

**Estado atual:** infraestrutura provisionada; primeira tentativa asiática falhou; correção de observabilidade pendente de implantação; primeira coleta bem-sucedida e histórico real de observações ainda não comprovados.

## Próximos passos

1. Revisar a correção de `http_status`, cabeçalhos e classe de erro.
2. Executar testes de 502, 429, timeout, erro de rede, retries e recuperação.
3. Implantar a correção somente após aprovação.
4. Repetir a coleta controlada da Ásia e comprovar persistência.
5. Validar Europa, Estados Unidos e Brasil, mantendo os agendamentos atuais.
6. Conferir versões, hashes, períodos de referência, atrasos e consolidação.

A investigação não antecipa conclusões sobre crise econômica, mercado cripto ou comparação com 1929. Falhas técnicas e lacunas de dados devem permanecer explícitas.

**Registro técnico detalhado:** [auditoria operacional no repositório dedicado](https://github.com/adrianogomessilva-commits/Era-do-gel-das-Criptmoedas-/blob/main/ATUALIZACAO-OPERACIONAL-2026-12-22.md).
