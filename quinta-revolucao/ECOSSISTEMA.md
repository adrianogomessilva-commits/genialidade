# Carta de arquitetura — Ecossistema Quinta Revolução

**Estado:** arquitetura conceitual e organizacional em desenvolvimento  
**Finalidade:** civil, pacífica e educativa  
**Princípio:** articular sem absorver.

## 1. Definição

A **Quinta Revolução** é um ecossistema independente que cataloga, conecta e facilita a cooperação entre iniciativas de pesquisa, tecnologia, segurança, educação e inovação. Ela possui identidade, governança e roteiro próprios.

Seu papel é de articulação: oferecer visão comum, catálogo, documentação de interfaces e princípios compartilhados quando aprovados. Não é proprietária automática dos projetos catalogados e não substitui suas lideranças, decisões, validações ou responsabilidades.

## 2. Projetos independentes

### Quinta Revolução
- Mantém a visão geral do ecossistema, sua demonstração conceitual e as regras de governança.
- Mantém um catálogo transparente de iniciativas, seus estágios de maturidade e suas relações declaradas.
- Não declara integração técnica quando existe apenas uma referência ou link entre projetos.

### Projeto Quântico
- Mantém escopo científico e computacional próprio.
- O módulo atual em `quantum_lab/` utiliza simulação clássica de sistemas quânticos pequenos, com modelos idealizados de ruído e decoerência.
- Não controla hardware quântico nem afirma vantagem quântica ou validação experimental.
- Documentação: [quantum_lab/README.md](../quantum_lab/README.md).

### Escala Atômica
- Mantém escopo próprio de estudo e modelagem computacional em escalas atômicas e de materiais.
- O módulo atual em `atomic_lab/` contém uma cadeia harmônica unidimensional clássica e idealizada; não representa a estrutura eletrônica de átomos nem um material real.
- Avanços futuros exigem métodos adequados, dados documentados e validação independente.
- Documentação: [atomic_lab/README.md](../atomic_lab/README.md).

## 3. Regras de independência

Cada projeto conserva:
1. Nome, finalidade, escopo e critérios de sucesso próprios.
2. Documentação, código-fonte, histórico e plano de evolução identificáveis.
3. Testes e validação compatíveis com seu domínio.
4. Registro de hipóteses, métodos, dados, versões, limitações e riscos.
5. Decisão própria sobre aceitar ou não integrações e contribuições externas.

Um link no catálogo da Quinta Revolução não representa parceria formal, incorporação, transferência de propriedade ou validação científica.

## 4. Formas permitidas de articulação

- Diretório público de projetos e seus estados de maturidade.
- Compartilhamento voluntário de padrões documentais e de segurança.
- Links para códigos, demonstrações e relatórios mantidos pelos próprios projetos.
- Interfaces entre sistemas somente quando houver especificação, testes, revisão e aprovação dos responsáveis.
- Revisões cruzadas opcionais, sem substituir a validação independente de cada domínio.

## 5. Segurança, ética e limites

- Finalidade exclusivamente civil, pacífica e educativa; não desenvolver armas nem aplicações militares.
- Sistemas demonstrativos permanecem isolados e não executam ações sobre infraestrutura real.
- Simulações não são apresentadas como medições, experimentos ou capacidades físicas.
- Nenhuma conexão a equipamentos ou laboratórios físicos sem projeto específico, autorização, profissionais qualificados e salvaguardas apropriadas.
- A supervisão humana, a prestação de contas e a segurança por padrão são requisitos permanentes.

## 6. Organização técnica atual

Os projetos Quântico e Escala Atômica possuem diretórios e documentação próprios neste repositório, mas ainda compartilham o mesmo repositório Git e parte do fluxo de integração contínua. Portanto, a independência nesta fase é de escopo, documentação e fronteiras de código; **a separação em repositórios Git independentes ainda não foi executada**.

Uma futura migração deverá ser feita em mudanças revisáveis, com preservação de histórico, testes, links e autoria. A Quinta Revolução continuará como catálogo e articulador, não como proprietária automática desses projetos.

## 7. Critério de maturidade

Toda iniciativa deve distinguir claramente:
- **Conceito:** intenção e hipótese documentadas.
- **Modelo:** código ou método reproduzível, com limites declarados.
- **Protótipo:** implementação testada em ambiente controlado.
- **Validação:** comparação independente com referências ou medições adequadas.
- **Aplicação:** avaliação de segurança, manutenção, custo, impacto e responsabilidade operacional.

## 8. Próximos passos

1. Manter o catálogo e as páginas com linguagem que reflita a independência real.
2. Dar a cada projeto um roteiro, testes e documentação próprios.
3. Registrar interfaces compartilhadas apenas quando existirem e forem verificadas.
4. Planejar a eventual separação de repositórios sem interromper o trabalho atual.
5. Revisar a arquitetura e a linguagem pública sempre que o estado técnico mudar.
