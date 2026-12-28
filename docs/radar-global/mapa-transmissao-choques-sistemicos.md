# RADAR GLOBAL — Mapa de transmissão de choques sistêmicos

**Estado:** modelo conceitual em desenvolvimento; não representa dados observados, previsão, probabilidade ou diagnóstico de uma entidade.  
**Finalidade:** organizar mecanismos pelos quais um choque localizado pode propagar-se entre setores, mercados, infraestrutura e regiões, e identificar pontos de observação e mitigação.

## 1. Como ler o mapa

O mapa descreve **canais possíveis**, não uma sequência inevitável. Um choque pode parar, ser absorvido, mudar de direção ou produzir efeitos diferentes conforme exposição, políticas, reservas, contratos, substitutos e resposta institucional.

Cada ligação deve ser classificada como:
- **Mecanismo conceitual:** relação plausível descrita pela teoria ou por documentação técnica; ainda não testada neste Radar.
- **Observação:** dado efetivamente coletado, com fonte, período, unidade e cobertura.
- **Evidência corroborada:** observação compatível com evidências independentes suficientes para a afirmação delimitada.
- **Hipótese/cenário:** possibilidade condicional ou simulação, nunca fato confirmado.

Nenhuma seta do diagrama prova causalidade. A ordem visual não representa cronologia obrigatória nem intensidade.

## 2. Visão geral dos canais

```mermaid
flowchart TD
    A[Gatilho ou perturbação] --> B[Exposição e vulnerabilidades]
    B --> C[Amplificação]
    C --> D[Transmissão entre mercados e setores]
    D --> E[Efeitos na economia real e infraestrutura]
    E --> F[Resposta, contenção e adaptação]
    F --> G[Estabilização ou recuperação]
    F -->|se insuficiente ou tardia| C
    D -->|realimentação possível| B
```

O ciclo de realimentação é uma possibilidade analítica, não uma afirmação de que todo choque se amplifica.

## 3. Etapas e perguntas de verificação

| Etapa | O que investigar | Exemplos de evidência necessária |
|---|---|---|
| Gatilho | Qual perturbação foi registrada? | Documento primário, série observada, data e escopo |
| Exposição | Quais setores, regiões ou contratos estão expostos? | Dados agregados de participação, dependência e cobertura |
| Vulnerabilidade | Há concentração, alavancagem, descasamento ou baixa substituibilidade? | Metadados e indicadores compatíveis, com limitações |
| Amplificação | Que mecanismo pode aumentar o impacto inicial? | Séries temporais, documentos contratuais/regulatórios e explicações alternativas |
| Transmissão | Por quais canais o efeito pode atravessar setores ou fronteiras? | Fluxos, exposições agregadas, comércio, financiamento ou dependências documentadas |
| Impacto | Quais resultados foram medidos? | Indicadores de atividade, preços, emprego, disponibilidade e qualidade de serviço |
| Contenção | Que amortecedores ou respostas foram acionados? | Medidas oficiais, dados posteriores e avaliação de efetividade |
| Recuperação | O sistema estabilizou? O que permanece vulnerável? | Séries posteriores, revisões, normalização e persistência de efeitos |

## 4. Canais de transmissão

### 4.1 Crédito, dívida e financiamento
- Condições de crédito podem alterar investimento, consumo e capital de giro.
- Aumento do serviço da dívida pode reduzir recursos disponíveis para outras despesas.
- Reprecificação, vencimentos concentrados ou menor disponibilidade de financiamento podem pressionar mutuários e intermediários.
- Indicadores candidatos: crédito/PIB, DSR, spreads quando licenciados, inadimplência agregada e condições de crédito.
- Cautela: crédito agregado não identifica a situação de uma organização; inadimplência pode ser publicada com defasagem.

### 4.2 Liquidez, colateral e mercados
- Necessidade de caixa pode levar à venda de ativos ou redução de posições.
- Quedas de preço podem afetar garantias e requisitos de margem, dependendo de contratos e regras.
- Interrupções de financiamento podem atravessar instituições e mercados conectados.
- Indicadores candidatos: taxas de financiamento oficiais, liquidez de mercado quando houver licença, volatilidade, volumes e dados agregados de balanço.
- Cautela: movimento de preço isolado não demonstra estresse de liquidez, manipulação ou contágio.

### 4.3 Câmbio, comércio e pagamentos
- Alterações cambiais podem afetar custos de importação, receitas externas e obrigações em moeda estrangeira.
- Atrasos logísticos ou de pagamento podem afetar cadeias e capital de giro.
- Indicadores candidatos: taxas oficiais de câmbio, reservas, comércio, fretes e dados de pagamentos publicados por autoridades.
- Cautela: distinguir valorização cambial, fluxos, posições brutas/líquidas e exposição efetiva.

### 4.4 Energia, alimentos e matérias-primas
- Choques de oferta ou demanda podem alterar custos de produção, transporte e consumo.
- A exposição varia conforme matriz energética, estoques, contratos, substitutos e políticas públicas.
- Indicadores candidatos: preços públicos de commodities, produção, comércio e inflação por categoria.
- Cautela: preço internacional não mede automaticamente o repasse doméstico nem a vulnerabilidade de um setor.

### 4.5 Economia real, emprego e setor público
- Redução de atividade pode repercutir em renda, emprego, arrecadação e demanda.
- Respostas fiscais e monetárias podem amortecer ou redistribuir impactos, com efeitos que dependem do contexto.
- Indicadores candidatos: produção industrial, vendas, comércio, desemprego, inflação e contas públicas oficiais.
- Cautela: séries têm frequências, revisões e coberturas diferentes; coincidência temporal não basta para atribuir causa.

### 4.6 Infraestrutura, comunicações e tecnologia
- Interrupções em energia, telecomunicações, nuvem, logística ou serviços digitais podem afetar atividades dependentes.
- Incidentes cibernéticos ou falhas operacionais podem criar indisponibilidade e efeitos em cadeia.
- Indicadores candidatos: comunicados oficiais de incidentes, métricas agregadas de disponibilidade e relatórios técnicos verificáveis.
- Cautela: não atribuir autoria, intenção ou alcance sem evidência primária; proteger detalhes que aumentem risco operacional.

### 4.7 Informação e confiança
- Informação incompleta, atrasada, contraditória ou falsa pode dificultar decisões e ampliar incerteza.
- Revisões e correções podem mudar a leitura de séries e eventos.
- Indicadores candidatos: atrasos de publicação, revisões, divergências documentadas e rastreabilidade das fontes.
- Cautela: não inferir intenção de enganar a partir de erro, atraso ou divergência isolados.

## 5. Matriz de ligação a preencher

Cada ligação entre dois nós deve ter um registro próprio. Campos mínimos:

| Campo | Regra |
|---|---|
| link_id | Identificador interno único |
| origem e destino | Nós neutros do mapa; não usar nomes individuais desnecessários |
| mecanismo | Explicação concisa e condicional |
| classe | Conceitual, observação, corroborada ou hipótese |
| indicador | Nome, definição, unidade e frequência |
| fonte | Instituição publicadora, dataset, URL/ID e licença |
| período | Referência, publicação, coleta e verificação separados |
| cobertura | País/região, setor, população e limitações |
| alternativa | Pelo menos uma explicação concorrente relevante |
| confiança | Descrição qualitativa justificada; não inventar pontuação |
| mitigação | Ponto de intervenção possível e autoridade competente, se documentada |
| revisão | Responsável, data, versão e justificativa |

Até que haja observações e validação, preencher apenas mecanismos conceituais e marcar os demais campos como **não coletado** ou **não verificado**.

## 6. Pontos de contenção a investigar

- Diversificação de fornecedores, rotas, fontes de energia e canais de financiamento.
- Reservas, colchões de liquidez e planos de continuidade, quando documentados.
- Transparência de exposição agregada e publicação tempestiva de dados.
- Testes de estresse com premissas públicas e cenários alternativos.
- Redundância e recuperação de serviços essenciais.
- Coordenação institucional e comunicação pública verificável.
- Correção rápida de informação material e preservação de histórico.

A lista não constitui recomendação operacional universal. A adequação depende do setor, da jurisdição, dos custos e das evidências disponíveis.

## 7. Fontes e integração

Usar como ponto de partida o [Dicionário inicial de indicadores e fontes públicas](./dicionario-indicadores-fontes.md). Priorizar dados gratuitos, oficiais, rastreáveis e com condições de uso verificadas. Antes de integrar ou redistribuir qualquer série, confirmar licença, limites, atribuição, frequência e estabilidade do serviço.

Dados de bolsas, índices comerciais e criptoativos não devem ser raspados nem redistribuídos sem autorização clara. Uma página pública ou API gratuita não significa licença para uso público/comercial.

## 8. Regras contra conclusões indevidas

1. Não converter uma ligação conceitual em causalidade comprovada.
2. Não usar uma série agregada para classificar uma empresa ou pessoa.
3. Não criar índice composto, probabilidade ou limiar sem método publicado, dados adequados e backtesting.
4. Não substituir dados ausentes por zero.
5. Exibir divergências, revisões e atrasos.
6. Considerar explicações alternativas e eventos concorrentes.
7. Exigir revisão humana antes de publicar alertas materiais.
8. Usar anonimização e o [Protocolo de verificação e prevenção de danos](./protocolo-verificacao-prevencao-danos.md).

## 9. Próximas etapas técnicas

1. Validar a taxonomia de nós e canais.
2. Criar esquema de dados para ligações e evidências, separado do esquema de observações.
3. Implementar visualização com filtros por canal, região, período e estado de evidência.
4. Testar com cenários inteiramente sintéticos, rotulados como simulação.
5. Selecionar uma família-piloto de indicadores públicos e conferir cada valor na fonte original.
6. Registrar defasagens, revisões e falhas de coleta.
7. Avaliar a utilidade do mapa com casos históricos sem ajustar o método a um único episódio.
8. Só então considerar sinais ou alertas, com validação e revisão documentadas.

## 10. Estado atual e limites

Este documento é uma arquitetura conceitual. Não há, por meio dele, dados em tempo real conectados, relações causais demonstradas, mapa de risco quantitativo, previsão, classificação de países ou entidades, nem alerta operacional. Qualquer protótipo visual deve exibir claramente **modelo conceitual / dados simulados** até que a integração e a validação sejam comprovadas.

**Princípio:** mapear o mecanismo sem inventar o acontecimento; acompanhar o sistema sem acusar indivíduos; mostrar a incerteza sem escondê-la.


## 11. Contrato de dados e testes

O contrato estrutural de cada ligação está em [schemas/radar-global/shock-link.schema.json](../../schemas/radar-global/shock-link.schema.json), com testes em [tests/radar_global/test_shock_link_schema.py](../../tests/radar_global/test_shock_link_schema.py).

O contrato exige mecanismo, classe de evidência, limitações e explicações alternativas. Ligações classificadas como observação ou evidência corroborada precisam de fonte, período de referência e cobertura. Uma ligação marcada como sustentada exige evidência e revisão humana registrada. Hipóteses e cenários não podem receber o estado sustentado.

A validação JSON Schema 2020-12 verifica apenas a estrutura. Não autentica fontes, não comprova a qualidade da evidência e não demonstra causalidade. O teste usa referências sintéticas e não representa dados reais.


## 12. Exemplo mínimo para desenvolvimento

O arquivo [shock-link-conceptual.json](../../examples/radar-global/shock-link-conceptual.json) demonstra uma ligação conceitual entre condições de crédito e atividade econômica. É um exemplo sintético, com estado `not_collected`, sem observações reais e sem afirmação causal. O teste automatizado carrega esse arquivo e verifica sua conformidade com o contrato JSON Schema.
