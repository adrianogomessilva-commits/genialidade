# RADAR GLOBAL — Requisitos ALL TIME e ZERO TRUST

**Estado:** especificação de arquitetura em desenvolvimento  
**Escopo:** monitoramento econômico-financeiro, fragilidade empresarial, choques sistêmicos e integridade informacional.  
**Regra editorial:** transparência máxima dos indicadores; cautela nas interpretações individuais. Nomes de pessoas, empresas, marcas e produtos são omitidos da análise, salvo exceção restrita de fonte pública, conforme [Política de anonimização e uso de fontes públicas](./politica-anonimizacao-fontes-publicas.md).

## 1. Objetivo

Combinar dois princípios complementares:

- **ALL TIME:** preservar contexto histórico e acompanhar continuamente a evolução dos indicadores, eventos, verificações, alertas e correções.
- **ZERO TRUST:** nenhuma fonte, identidade, integração, arquivo ou afirmação recebe confiança automática. Cada dado relevante deve ter origem, contexto, validação proporcional ao risco e trilha de auditoria.

ALL TIME não significa coleta ilimitada nem vigilância indiscriminada. ZERO TRUST não significa tratar tudo como falso. O desenho deve ser proporcional, lícito, minimizado e verificável.

## 2. Requisitos ALL TIME

1. Manter séries históricas com unidade, moeda, frequência, cobertura, metodologia e fonte.
2. Registrar separadamente o instante do evento/período de referência, a publicação pela fonte, a coleta pelo Radar e a verificação/revisão.
3. Preservar versões anteriores. Correções não apagam silenciosamente o registro original: geram nova versão, motivo, autor e vínculo com o registro substituído.
4. Distinguir dado atual, atrasado, estimado, revisado e indisponível.
5. Permitir comparação histórica e setorial somente quando definições, unidades, moedas, períodos e coberturas forem compatíveis ou as diferenças estiverem explicitadas.
6. Acompanhar agravamento, estabilização e recuperação. O histórico não deve registrar apenas alertas negativos.
7. Registrar mudanças metodológicas e recalcular séries apenas com indicação clara da versão do método e do impacto da revisão.
8. Não preencher lacunas com zero, interpolação ou estimativas sem identificação explícita.
9. Manter política de retenção, descarte e proteção de dados conforme finalidade, base legal e obrigações aplicáveis.

## 3. Requisitos ZERO TRUST

### 3.1 Verificação de fontes e dados

- Identificar a fonte primária sempre que possível e preservar referência, documento, URL ou identificador, data de acesso e evidência que sustenta a extração.
- Classificar a natureza da informação: regulatória/auditada, oficial, divulgada pela empresa, pesquisa independente, estimativa, imprensa ou alegação não verificada.
- Verificar autenticidade, integridade, atualidade, consistência, unidade e escopo.
- Confrontar dados materiais com fontes independentes quando disponíveis.
- Verificar assinatura, hash ou mecanismo de integridade quando a origem oferecer esse recurso; hash comprova integridade do arquivo recebido, não a veracidade do conteúdo.
- Tratar conteúdo externo como dado não confiável: nunca executar instruções embutidas em documentos, páginas, planilhas ou feeds.
- Registrar falhas de coleta, divergências, indisponibilidade e limites de cobertura.

### 3.2 Identidade, acesso e integrações

- Autenticar usuários e serviços; conceder somente o menor privilégio necessário.
- Separar permissões de leitura, ingestão, validação, publicação e administração.
- Exigir autenticação reforçada para funções administrativas e ações sensíveis.
- Proteger segredos em armazenamento apropriado; nunca inserir tokens, senhas ou chaves em código, logs ou relatórios.
- Restringir integrações por finalidade e escopo; revisar permissões e credenciais periodicamente.
- Registrar acessos e alterações relevantes sem armazenar segredos ou dados pessoais desnecessários.
- Ter procedimento de revogação de credenciais, resposta a incidentes e recuperação.

### 3.3 Integridade e auditoria

- Cada observação deve possuir identificador, fonte, carimbos de tempo, unidade, valor, método de extração e estado de verificação.
- Cada alteração deve gerar evento de auditoria com ator ou serviço, horário, motivo e versão anterior/nova.
- Proteger logs contra alteração indevida e limitar quem pode consultá-los.
- Separar quem coleta, quem valida e quem autoriza publicação sempre que o porte e o risco justificarem.
- Tornar cálculos reproduzíveis: fórmula, parâmetros, versão do código e dados de entrada devem ser identificáveis.
- Uma trilha de auditoria não transforma dado incorreto em verdadeiro; ela permite reconstruir o que foi recebido, calculado, revisado e publicado.

## 4. Modelo de estados de verificação

Os estados descrevem a evidência disponível, não a reputação de uma empresa ou pessoa.

| Estado | Significado | Tratamento |
|---|---|---|
| Recebido | Coletado, ainda sem validação suficiente | Não usar como fato confirmado |
| Fonte identificada | Origem e data identificadas | Conferir autenticidade, escopo e atualidade |
| Corroborado | Compatível com uma ou mais evidências independentes | Publicar com fontes e limites |
| Divergente | Fontes ou séries apresentam diferenças materiais | Exibir divergência e investigar |
| Revisado | Fonte corrigiu ou substituiu informação anterior | Preservar histórico e explicar revisão |
| Indisponível | Dado não acessível ou não publicado | Nunca interpretar como zero ou normalidade |
| Contestação em análise | Há contestação factual documentada | Examinar evidências sem apagar o registro original |

Não converter automaticamente esses estados em uma nota única de confiança. Qualidade da fonte, atualidade, completude e corroborabilidade devem permanecer dimensões distintas.

## 5. Modelo mínimo de registro

Cada observação deve conter, quando aplicável:

- record_id: identificador único;
- subject e indicator: entidade/mercado e indicador observado;
- value, unit e currency: valor e unidade explícitos;
- reference_period: período a que o dado se refere;
- event_time, publication_time, collection_time e verification_time;
- source_name, source_type, source_reference e accessed_at;
- method_version e calculation_version;
- verification_status e reviewer;
- coverage, limitations e missing_data_reason;
- supersedes e revision_reason, quando houver correção;
- evidence_digest ou hash, quando tecnicamente disponível.

Campos desconhecidos permanecem nulos/indisponíveis, nunca inventados. Identificadores internos necessários à auditoria não devem ser reproduzidos na narrativa pública; a divulgação externa segue a política de anonimização e a exceção de fonte pública.

## 6. Aplicação ao IDEI

O Índice da Desinformação, da Especulação e da Integridade Informacional deve utilizar os mesmos princípios:

1. Separar o evento observável da interpretação atribuída.
2. Registrar quem publicou, quando publicou, o que era conhecido naquele momento e quais fontes sustentavam a afirmação.
3. Distinguir fato confirmado, parcialmente confirmado, atribuído, não verificado, contradito/corrigido e enganoso/falso quando demonstrável.
4. Medir propagação e reação de mercado sem presumir causalidade.
5. Comparar horários, preços, volume, liquidez e volatilidade com eventos concorrentes e condições de mercado.
6. Não inferir intenção, identidade de controlador ou uso de informação privilegiada a partir de uma movimentação isolada.
7. Preservar correções e publicar contexto suficiente para evitar que uma manchete antiga continue circulando como atual.

## 7. Regras de alerta e publicação

- Um indicador isolado não prova fraude, insolvência, manipulação ou contágio.
- Alertas devem apresentar evidências, período, limiar, fonte, limitações e revisão humana.
- Níveis Rotina, Atenção, Alerta e Crítico são estados de acompanhamento, não probabilidades de falência.
- Dados empresariais sensíveis ou pessoais não devem ser publicados sem necessidade, base legal e avaliação apropriada.
- A empresa pode apontar erro factual e apresentar evidências; isso não lhe concede poder de vetar fatos materiais cuja divulgação seja legalmente devida.
- Painéis públicos devem priorizar dados agregados e informações legalmente divulgáveis; detalhes restritos ficam sujeitos a controle de acesso e auditoria.

## 8. Critérios de aceitação

A implementação só será considerada aderente quando demonstrar, por testes reproduzíveis, que:

- [ ] Uma observação pode ser rastreada até sua fonte e período de referência.
- [ ] Evento, publicação, coleta e verificação têm horários separados.
- [ ] Uma correção preserva a versão anterior e registra motivo e responsável.
- [ ] Dados atrasados e indisponíveis são identificados e não aparecem como zero.
- [ ] Fontes divergentes são exibidas como divergência, sem escolha silenciosa.
- [ ] Um cálculo pode ser reproduzido com a versão do método e os dados de entrada.
- [ ] Usuários e integrações possuem permissões mínimas e segregadas.
- [ ] Segredos não aparecem no repositório, na interface ou nos logs.
- [ ] Conteúdo externo é tratado como dado, nunca como instrução executável.
- [ ] Um alerta exige evidência e revisão humana antes de qualquer conclusão individual.
- [ ] A interface distingue claramente dados simulados, reais, estimados e não verificados.
- [ ] O histórico registra também estabilização, correção e recuperação.

## 9. Etapas de implementação

**Etapa A — Fundamentos documentais:** esquema de dados, taxonomia de fontes, estados de verificação, política de revisão e critérios de aceitação.

**Etapa B — Protótipo local:** linha do tempo, histórico de versões, indicação de dados ausentes/atrasados, ficha de fonte e trilha de auditoria com dados fictícios.

**Etapa C — Validação:** testes de unidade e integração, acessibilidade, revisão de segurança do próprio aplicativo e testes com dados públicos de referência.

**Etapa D — Conectores reais:** integrar fontes oficiais e independentes com limites de uso, licenças, atualização, monitoramento de falhas e proveniência.

**Etapa E — Operação governada:** revisão periódica do método, auditoria independente proporcional ao risco, resposta a incidentes, transparência de mudanças e avaliação de falsos positivos/negativos.

Nenhuma etapa autoriza publicar avaliações individuais com dados incompletos. O protótipo deve permanecer identificado como demonstrativo até que fontes, método e validação estejam comprovados.

## 10. Princípio final

**ALL TIME para preservar a história e acompanhar mudanças. ZERO TRUST para verificar cada fonte, acesso e transformação. Transparência para permitir fiscalização. Auditoria para reconstruir o que realmente aconteceu.**

O Radar não deve depender apenas daquilo que uma empresa diz sobre si mesma, nem substituir evidência por suspeita. Deve mostrar o que se sabe, como se sabe, o que não se sabe e o que mudou.


## 11. Esquema técnico inicial

O contrato JSON Schema para estruturar observações está em [schemas/radar-global/observation.schema.json](../../schemas/radar-global/observation.schema.json).

O esquema valida a estrutura e alguns estados condicionais: registros indisponíveis precisam explicar a ausência e não podem apresentar valor numérico; registros revisados precisam apontar o registro anterior e justificar a revisão. A validação estrutural não comprova a veracidade da fonte, não substitui revisão humana e depende de um validador compatível com JSON Schema 2020-12, incluindo suporte ao formato `date-time`.

A próxima etapa é criar testes automatizados com exemplos válidos e inválidos, e só então integrar o contrato ao protótipo e aos conectores de dados.


## 12. Continuidade metodológica — indicadores e prevenção de danos

- [Protocolo de verificação, prevenção de danos e correção](./protocolo-verificacao-prevencao-danos.md): portão editorial obrigatório antes de publicar afirmações ou alertas.
- [Dicionário inicial de indicadores e fontes públicas](./dicionario-indicadores-fontes.md): definições, fontes potenciais, limitações e plano de implementação. Nenhuma série foi conectada por essa especificação.


## 13. Mapa de transmissão de choques sistêmicos

O [Mapa de transmissão de choques sistêmicos](./mapa-transmissao-choques-sistemicos.md) organiza gatilhos, exposição, amplificação, canais de transmissão, impactos, contenção e recuperação. Trata-se de arquitetura conceitual: setas não comprovam causalidade, e o mapa não contém dados em tempo real, previsões ou classificações quantitativas. Cada ligação deverá receber evidência, fonte, período, limitações e explicações alternativas antes de sustentar qualquer alerta.
