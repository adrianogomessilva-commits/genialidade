# RADAR GLOBAL — coleta histórica e operação Cloudflare

**Estado:** coletor em Worker de desenvolvimento, D1 separado e fonte WDI. A primeira execução e o agendamento devem ser conferidos nos registros operacionais; a existência do código não prova que uma coleta foi executada.

## Fonte e escopo
Primeira fonte: API v2 do World Bank para World Development Indicators (WDI). A API pública não exige chave. O catálogo WDI indica licença CC BY 4.0; a atribuição do provedor original por indicador é preservada.
Indicadores anuais: `NY.GDP.MKTP.KD.ZG` crescimento do PIB real; `FP.CPI.TOTL.ZG` inflação ao consumidor; `SL.UEM.TOTL.ZS` desemprego estimado pela ILO.
Cobertura piloto:
- Ásia: China, Índia, Indonésia, Japão, Coreia do Sul e Singapura.
- Europa: Alemanha, França, Reino Unido, Itália, Espanha e Países Baixos.
- Estados Unidos; Brasil.
As amostras não representam a totalidade dos continentes. A frequência permanece anual; a coleta diária atualiza a cópia e detecta revisões, mas não transforma as séries em indicadores intradiários. Não inclui bolsa, preços de ativos ou cripto.

## Histórico de versões
D1 mantém catálogo de fontes, regiões e indicadores; cada tentativa de coleta; observação corrente por país/indicador/período; histórico de versões escrito por triggers SQL quando a resposta da fonte muda; e consolidações diárias. O hash abrange o registro retornado pela API, não apenas o número.
Um valor nulo publicado pela fonte é guardado como `not_available`, com justificativa. Ausência de valor não vira zero e nenhuma lacuna é preenchida por estimativa silenciosa.

## Resiliência da coleta
- A API de origem é consultada com até três tentativas por página em falhas de rede, HTTP 429 e respostas 5xx.
- O cabeçalho `Retry-After` é respeitado com espera limitada a dois segundos; sem esse cabeçalho, os intervalos são progressivos e curtos.
- Erros permanentes do cliente (por exemplo, HTTP 404) não são repetidos.
- A etapa dos Estados Unidos e Brasil tenta as duas regiões de forma independente. Uma falha em uma delas não impede a tentativa da outra; o job registra falha agregada ao final se necessário.
- Paginação é validada e limitada; resposta sem registros no escopo esperado é tratada como falha, não como coleta bem-sucedida vazia.
- Cada erro mantém estado e mensagem na tabela de execuções, com logs estruturados sem incluir valores pessoais.

## Frescor operacional
- `current`: última coleta bem-sucedida em até 36 horas e execução mais recente bem-sucedida.
- `delayed`: execução mais recente parcial/falha ou sucesso anterior entre 36 e 72 horas.
- `unavailable`: sem coleta bem-sucedida ou sucesso há mais de 72 horas.
Esses limites avaliam o coletor, não o ciclo econômico nem o atraso de publicação da fonte. O painel separa último ano com valor (`latestReferencePeriod`), última atualização informada pela API (`source_data_last_updated`) e horário da última coleta bem-sucedida. Se a API não informar a data de atualização, o campo permanece nulo.

## Horários
Cron Triggers ativos usam UTC:
- `0 6 * * *`: Ásia (03:00 em Brasília; 15:00 em Tóquio).
- `0 10 * * *`: Europa (07:00 em Brasília; horário local europeu varia com horário de verão).
- `0 14 * * *`: Estados Unidos e Brasil (11:00 em Brasília; horário dos EUA varia com horário de verão).
- `0 22 * * *`: consolidação perto de 19:00 em Brasília (UTC−3).
São janelas do coletor, não horários oficiais de abertura/fechamento de bolsas. A rotina do piloto é diária; cada fonte futura exigirá frequência e calendário próprios.

## Endereços de desenvolvimento
- Worker de coleta: `https://radar-global-collector-dev.genialidadesystem.workers.dev`.
- Painel de séries históricas no Pages Preview: `/radar-global/dados/`.
- Banco D1: `radar-global-dev` (ambiente isolado de desenvolvimento).

## API somente leitura
- `GET /health`
- `GET /api/regions`
- `GET /api/status`
- `GET /api/series?region=asia&country=CHN&indicator=NY.GDP.MKTP.KD.ZG`
- `GET /api/versions?region=asia&country=CHN&indicator=NY.GDP.MKTP.KD.ZG`
- `GET /api/report/latest`
- `GET /api/report/versions?date=AAAA-MM-DD`

Cada consolidação do mesmo dia recebe uma versão arquivada quando o conteúdo muda. Atualizações idênticas de horário não criam versões repetidas.
A API pública não oferece gravação; somente o cron escreve no banco.

## Limites
WDI é anual e não cobre índices de bolsa, cotações intradiárias, câmbio em tempo real nem criptoativos. Não existe score global, probabilidade de crise ou limiar econômico aprovado. A consolidação é operacional e descritiva, não uma conclusão causal nem recomendação de investimento. Notificações externas não estão ativadas.
Referências: https://datahelpdesk.worldbank.org/knowledgebase/articles/889392 ; https://datacatalog.worldbank.org/search/dataset/0037712/world-development-indicators ; https://creativecommons.org/licenses/by/4.0/ ; https://developers.cloudflare.com/d1/worker-api/ ; https://developers.cloudflare.com/workers/configuration/cron-triggers/
