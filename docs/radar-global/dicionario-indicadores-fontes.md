# RADAR GLOBAL — Dicionário inicial de indicadores e fontes públicas

**Estado:** desenho metodológico; não é painel de dados atuais nem classificação de países, setores ou empresas.  
**Objetivo:** transformar o estudo de choques sistêmicos em um conjunto rastreável de indicadores, com definições, fontes potenciais, limitações e regras de interpretação.

## 1. Princípios de construção

1. Começar por séries agregadas, públicas e com metodologia documentada.
2. Registrar separadamente período de referência, publicação, coleta e revisão.
3. Comparar séries apenas quando unidade, cobertura, periodicidade, moeda e definição forem compatíveis.
4. Não inventar valores, limiares, taxas-base ou disponibilidade de dados.
5. Não tratar um indicador isolado como prova de crise, insolvência, fraude ou contágio.
6. Não classificar organizações privadas com base em dados incompletos ou agregados.
7. Preservar vintages e revisões sempre que a fonte disponibilizar histórico.
8. Só construir alertas depois de avaliar séries históricas, falsos positivos, falsos negativos e estabilidade metodológica.

## 2. Famílias de indicadores

| Família | Indicador | O que observa | Interpretação cautelosa |
|---|---|---|---|
| Crédito | Crédito ao setor não financeiro / PIB | Intensidade do crédito na economia | Lacunas e tendências de crédito não provam crise; considerar ciclo, inflação, composição e metodologia |
| Endividamento | Debt Service Ratio (DSR) | Parcela da renda usada em juros e amortizações | A dinâmica temporal costuma ser mais informativa que comparar níveis absolutos entre países |
| Solidez financeira | Capital regulatório / ativos ponderados por risco | Capacidade de absorção de perdas | Definições e regras prudenciais podem variar; usar metadados nacionais |
| Qualidade de ativos | Empréstimos inadimplentes / empréstimos brutos | Deterioração da carteira de crédito | Defasagem de reconhecimento, cobertura e classificação precisam ser consideradas |
| Liquidez bancária | Ativos líquidos / passivos de curto prazo | Capacidade de enfrentar saídas e vencimentos | Não equivale a caixa imediatamente disponível em todas as circunstâncias |
| Rentabilidade | Retorno sobre ativos e patrimônio | Resultado relativo à base de ativos/capital | Lucro pode coexistir com problemas de caixa, qualidade de ativos ou liquidez |
| Ciclo econômico | Composite Leading Indicator (CLI) | Sinais qualitativos de pontos de inflexão do ciclo | É indicador qualitativo, sujeito a revisões; não deve ser lido como previsão quantitativa do PIB |
| Atividade | Produção industrial, vendas, comércio e desemprego | Desaceleração ou recuperação da economia real | Frequências, calendários e coberturas variam por país |
| Preços e câmbio | Inflação, câmbio e reservas internacionais | Pressões de preços e vulnerabilidade externa | Diferenciar taxa nominal/real, bruto/líquido e efeito de valorização |
| Commodities | Preços internacionais de energia, metais e alimentos | Choques de custo e termos de troca | Preço global não mede exposição doméstica nem repasse ao consumidor |
| Interconexão | Crédito transfronteiriço e posições bancárias internacionais | Canais potenciais de transmissão | Exposição agregada não identifica automaticamente contraparte individual |
| Informação | Revisões, atrasos, divergências e indisponibilidade | Qualidade e tempestividade das informações | Falta de publicação não prova ocultação, deterioração ou normalidade |

## 3. Fontes públicas de referência

### 3.1 Banco de Compensações Internacionais (BIS)

- **Debt Service Ratios (DSR):** https://data.bis.org/topics/DSR  
  Mede o serviço da dívida — juros mais amortizações — em relação à renda. A série é trimestral. A metodologia usa aproximações agregadas; o próprio BIS recomenda cautela ao comparar níveis absolutos entre países e considera mais útil observar a evolução de cada país em relação à sua própria média. A cobertura e a decomposição variam entre economias.
- **Crédito ao setor não financeiro:** https://data.bis.org/topics/TOTAL_CREDIT  
  Inclui crédito ao governo e ao setor privado não financeiro, com desagregações para famílias e empresas não financeiras. Registrar se a série usada é crédito total ou crédito bancário.

### 3.2 Fundo Monetário Internacional (FMI)

- **Financial Soundness Indicators (FSIs):** https://data.imf.org/  
  Usar os metadados e o guia de compilação para indicadores de adequação de capital, qualidade de ativos, rentabilidade, liquidez e sensibilidade a risco de mercado. Indicadores agregados do sistema financeiro não devem ser convertidos em avaliação de uma instituição individual.
- **Guia de compilação:** https://www.imf.org/en/publications/manuals-guides/issues/2016/12/31/financial-soundness-indicators-compilation-guide-17619  
  O guia descreve conceitos, fontes e métodos de compilação. A versão e as atualizações aplicáveis devem ser verificadas antes da implementação.

### 3.3 Organização para a Cooperação e Desenvolvimento Econômico (OCDE)

- **Composite Leading Indicators:** https://www.oecd.org/en/data/datasets/oecd-composite-leading-indicators-clis.html  
  Indicadores concebidos para sinalizar pontos de inflexão do ciclo econômico. A própria OCDE esclarece que a leitura é qualitativa, não quantitativa. A série é revisada; preservar as versões originalmente publicadas quando possível.

### 3.4 Banco Mundial

- **Global Economic Monitor:** https://datacatalog.worldbank.org/search/dataset/0037798/global-economic-monitor  
  Reúne indicadores de alta frequência sobre preços ao consumidor, câmbio, reservas, PIB, produção industrial, comércio, vendas, mercados e desemprego. Frequência e cobertura variam conforme a série e o país.
- **Commodity Prices:** https://datacatalog.worldbank.org/search/dataset/0038238/commodity-prices-history-and-projections  
  Fonte para séries históricas de preços de commodities. Distinguir dados históricos de projeções e verificar a data de atualização e a licença de uso.

Essas fontes são candidatas metodológicas; a presença do link nesta ficha não significa que todos os indicadores foram coletados, conectados, atualizados ou validados no protótipo.

## 4. Campos obrigatórios por série

Cada série importada deverá ter:
- series_id e nome neutro;
- instituição publicadora e nome do conjunto de dados;
- URL/identificador e licença/termos de uso;
- país, setor, população e cobertura;
- definição do indicador e fórmula publicada;
- unidade, moeda, ajuste sazonal e base de preços;
- frequência e calendário de publicação;
- período de referência e data de atualização;
- revisões/vintages disponíveis;
- método de transformação aplicado pelo Radar;
- limitações, lacunas e comparabilidade;
- hash ou identificador da cópia de origem, quando permitido.

## 5. Regras para transformar séries em sinais

### 5.1 Normalização

Não padronizar séries incompatíveis em um único escore. Se for necessária uma transformação estatística, documentar:
- população de referência;
- janela histórica;
- tratamento de sazonalidade e tendência;
- regra para valores extremos;
- política para dados ausentes;
- tratamento de revisões;
- sensibilidade a mudanças na janela.

Uma pontuação padronizada não remove diferenças de conceito nem torna países comparáveis automaticamente.

### 5.2 Limiares

Não definir limiares universais por conveniência visual. O limiar deve ser:
- justificado por literatura, regra oficial ou backtest;
- específico à família de indicadores e, quando necessário, ao contexto nacional;
- testado em diferentes períodos e regimes;
- acompanhado de sensibilidade e taxa de falsos alarmes;
- revisto quando a série ou metodologia mudar.

Enquanto isso, apresentar trajetória, variação, período e qualidade dos dados, sem rotular como alerta de crise.

### 5.3 Confirmação multissinal

Um alerta sistêmico exige combinação de dimensões independentes, por exemplo:
- pressão de crédito/endividamento;
- deterioração de atividade ou emprego;
- estresse de financiamento/liquidez;
- transmissão por comércio, câmbio ou contrapartes;
- confirmação documental e revisão humana.

A combinação deve ser testada; não é uma regra de causalidade automática. A ausência de uma dimensão não deve ser preenchida com estimativa silenciosa.

## 6. Plano de implementação

1. Escolher uma família-piloto: crédito e serviço da dívida.
2. Baixar uma série pública de teste e registrar metadados completos.
3. Conferir valores e unidades contra a página original da fonte.
4. Armazenar a série sem sobrescrever versões anteriores.
5. Criar testes de consistência temporal, unidade, ausência e revisão.
6. Comparar a leitura do Radar com a documentação metodológica da fonte.
7. Fazer backtest em períodos de expansão, estresse e recuperação, sem ajustar limiares para um único episódio.
8. Publicar metodologia e limitações antes de apresentar alertas.

## 7. O que ainda não foi feito

- Nenhuma série foi importada ou conectada por esta especificação.
- Não há valores atuais, score global, probabilidade de crise ou classificação de países/empresas.
- Não há limiares de alerta aprovados.
- Não há backtest concluído.
- Não há avaliação independente da metodologia.
- Não há integração com APIs ou bases financeiras.

## 8. Referências consultadas para esta versão

- BIS Data Portal — DSR, metadados e FAQ: https://data.bis.org/topics/DSR e https://data.bis.org/faq
- BIS Data Portal — Total Credit: https://data.bis.org/topics/TOTAL_CREDIT
- FMI — Financial Soundness Indicators Compilation Guide: https://www.imf.org/en/publications/manuals-guides/issues/2016/12/31/financial-soundness-indicators-compilation-guide-17619
- OCDE — Composite Leading Indicators: https://www.oecd.org/en/data/datasets/oecd-composite-leading-indicators-clis.html
- Banco Mundial — Global Economic Monitor: https://datacatalog.worldbank.org/search/dataset/0037798/global-economic-monitor
- Banco Mundial — Commodity Prices: https://datacatalog.worldbank.org/search/dataset/0038238/commodity-prices-history-and-projections

**Regra final:** o Radar não deve parecer mais preciso do que as fontes que o sustentam. Quando a fonte é aproximada, revisável, incompleta ou qualitativa, a apresentação do indicador deve dizer isso claramente.


## 9. Contrato técnico de séries temporais

O contrato [time-series.schema.json](../../schemas/radar-global/time-series.schema.json) padroniza metadados e observações sem presumir que uma fonte esteja conectada. Cada série registra publicador, conjunto de dados, referência original, situação da licença, geografia, cobertura, frequência, unidade, ajuste sazonal e estado da coleta.

Estados de licença:
- `verified_permits_use`: uso permitido verificado nos termos aplicáveis;
- `review_required`: revisão dos termos ainda necessária;
- `restricted`: uso limitado ou não permitido para a finalidade pretendida;
- `unknown`: condição não verificada.

Estados de coleta distinguem metadados apenas, dados disponíveis, disponibilidade parcial, indisponibilidade e ausência de conexão. Isso impede que a existência de uma ficha seja confundida com ingestão efetiva.

Cada observação registra período de referência, valor e estado. Registros ausentes, ainda não publicados ou não coletados exigem valor nulo e justificativa; não podem ser representados por zero. Revisões exigem nota explicativa. A estrutura de exemplo em [time-series-metadata-only.json](../../examples/radar-global/time-series-metadata-only.json) contém metadados sintéticos e nenhuma observação.

O teste `test_time_series_schema.py` verifica o contrato e os casos de ausência, revisão, URI inválida e propriedades inesperadas. O workflow existente descobre automaticamente os testes Python em `tests/radar_global`; nenhuma nova rotina de publicação foi criada.

**Limite:** JSON Schema valida estrutura e formatos, não verifica se a fonte existe, se a licença foi interpretada corretamente, se os dados são verdadeiros ou se uma série é comparável. Essas verificações continuam exigindo validação externa e revisão humana.
