# GENIALIDADE — GLOBAL TECHNOLOGY & SECURITY SYSTEM

Repositório central da presença digital GENIALIDADE. As áreas e iniciativas mantêm finalidades próprias; a Quinta Revolução é um ecossistema independente de articulação de projetos.

## 🌐 Site oficial

**[Acessar GENIALIDADE](https://genialidade-system.pages.dev/)**

### Áreas do projeto

| Área | Endereço | Conteúdo |
|---|---|---|
| GENIALIDADE | [Abrir site](https://genialidade-system.pages.dev/) | Página institucional e apresentação geral |
| GENIALIDADESYSTEM | [Abrir área System](https://genialidade-system.pages.dev/system/) | Inteligência, tecnologia, segurança e projetos digitais |
| Calculadora Estatística | [Abrir calculadora](https://genialidade-system.pages.dev/calculadora/) | Análise descritiva e comparação de conjuntos de dados |
| GENIALIDADE PRODUÇÕES | [Abrir Produções](https://genialidade-system.pages.dev/producoes/) | Espaço de criação, arte e cultura |

## 🧭 Estrutura do repositório

```text
.
├── index.html                  # Página institucional principal
├── assets/
│   └── genialidade-quinta-revolucao.svg # Arte institucional da Quinta Revolução
├── system/
│   └── index.html              # Área GENIALIDADESYSTEM
├── producoes/
│   └── index.html              # Área GENIALIDADE PRODUÇÕES
├── calculadora/
│   ├── index.html              # Interface da calculadora
│   ├── app.js                  # Lógica dos cálculos
│   ├── style.css               # Estilos da aplicação
│   ├── manifest.json           # Configuração PWA
│   ├── sw.js                   # Cache e suporte offline
│   ├── icon.svg                # Ícone da aplicação
│   └── assets/                 # Identidade visual e recursos
├── AUTORIA.md                  # Informações de autoria
└── README.md                   # Esta documentação
```

## 📊 Calculadora Estatística

A aplicação permite inserir até três conjuntos de valores, manualmente ou por arquivos CSV/TXT. A versão atual reúne ferramentas de estatística descritiva e comparação de amostras, incluindo medidas de posição e dispersão, intervalos de confiança, visualizações e relatórios.

**Privacidade:** os cálculos desta versão são executados no navegador. Os dados inseridos não são enviados a um servidor pela aplicação.

**Atenção metodológica:** resultados estatísticos dependem da qualidade dos dados, das hipóteses e da escolha do teste. Testes não paramétricos com aproximações assintóticas exigem cautela, especialmente em amostras pequenas. A ferramenta é de apoio e não substitui revisão técnica quando a análise exigir validação especializada.

## 🚀 Publicação

O site é hospedado no **Cloudflare Pages**, conectado ao repositório GitHub.

- Repositório: [adrianogomessilva-commits/genialidade](https://github.com/adrianogomessilva-commits/genialidade)
- Branch de produção: `main`
- Diretório de publicação: raiz do repositório (`.`)
- Comando de build: não necessário para este site HTML/CSS/JavaScript estático.
- Publicação: novos commits enviados à branch `main` acionam o fluxo de deploy configurado no Cloudflare Pages.

## 🛠️ Desenvolvimento local

Como o projeto é estático, basta clonar o repositório e servir a pasta raiz com um servidor HTTP local:

```bash
git clone https://github.com/adrianogomessilva-commits/genialidade.git
cd genialidade
python -m http.server 8000
```

Depois, abra `http://localhost:8000` no navegador. Também é possível abrir os arquivos HTML diretamente, mas um servidor local oferece uma experiência mais próxima da hospedagem real.

## Segurança, acessibilidade e validação

O projeto aplica camadas de proteção e verificações contínuas:

- O arquivo _headers configura Content Security Policy (CSP), restringindo scripts à própria origem e bloqueando scripts inline, objetos incorporados e enquadramento por outros sites.
- Cabeçalhos adicionais ativam proteção contra MIME sniffing, política de referência restrita, HSTS, isolamento de origem e bloqueio de permissões de câmera, microfone, geolocalização, pagamentos e USB.
- Os scripts do site são servidos em arquivos JavaScript locais; a política não permite unsafe-eval.
- A folha acessibilidade.css oferece foco de teclado visível, atalho para pular ao conteúdo, alvos de toque maiores em telas pequenas e respeito à preferência por movimento reduzido.
- O GitHub Actions verifica links e recursos locais, âncoras, texto alternativo de imagens, links externos seguros, política CSP e sintaxe dos arquivos JavaScript.
- O mesmo fluxo executa a suíte Python de regressão dos modelos quânticos e atômicos com `python -m unittest discover -s tests -v`, usando Python 3.12.

O site continua estático e a calculadora processa os dados no próprio navegador. Essas proteções reduzem riscos, mas não substituem revisões regulares nem garantem segurança absoluta.

## Identidade e autoria

**GENIALIDADE**  
GLOBAL TECHNOLOGY & SECURITY SYSTEM

Projeto independente idealizado por **Adriano Gomes Da Silva**.

Contato institucional: [WhatsApp](https://wa.me/5511988446539)

---

© GENIALIDADE. Conteúdo e projetos apresentados conforme seu estágio efetivo de desenvolvimento.

## Quinta Revolução — ecossistema independente e articulador

A **Quinta Revolução** é um ecossistema independente, com identidade, governança e roteiro próprios. Seu papel é **articular iniciativas autônomas** por meio de um catálogo comum, documentação, padrões de segurança e cooperação voluntária.

A Quinta Revolução não absorve os projetos, não toma suas decisões técnicas e não transforma suas entregas em capacidades próprias. Cada iniciativa preserva seu objetivo, responsáveis, código, documentação científica, testes, critérios de validação e ritmo de evolução.

### Iniciativas atualmente catalogadas

| Iniciativa | Escopo próprio | Evidência e documentação |
|---|---|---|
| **Quinta Revolução** | Ecossistema articulador, governança, catálogo e demonstração conceitual. | [Visão do ecossistema](quinta-revolucao/README.md) · [Carta de arquitetura](quinta-revolucao/ECOSSISTEMA.md) |
| **Projeto Quântico** | Estudo de fundamentos quânticos e simulação computacional clássica de circuitos pequenos, ruído e decoerência. | [Documentação do laboratório](quantum_lab/README.md) · [Painel didático](quantum_lab/dashboard.html) |
| **Escala Atômica** | Modelagem computacional didática de fenômenos e modelos em escala atômica; a cadeia harmônica atual é clássica e idealizada. | [Documentação do laboratório](atomic_lab/README.md) |

### Como funciona a integração

- A Quinta Revolução pode apresentar e conectar iniciativas sem fundir seus repositórios, equipes, resultados ou responsabilidades.
- A colaboração técnica entre projetos é opcional e depende de escopo, autorização, documentação e revisão.
- Resultados simulados permanecem identificados como simulações; nenhuma demonstração será anunciada como experimento físico ou produto operacional.
- As iniciativas seguem finalidade civil, pacífica e educativa. Não há objetivo de desenvolvimento militar ou de armamentos.

### Estado da organização técnica

Nesta etapa, os projetos Quântico e Escala Atômica estão em diretórios distintos dentro do mesmo repositório GitHub (\`quantum_lab/\` e \`atomic_lab/\`). Isso organiza suas fronteiras de código e documentação, mas **ainda não significa que tenham repositórios Git independentes**. Uma eventual separação em repositórios próprios será tratada como etapa administrativa e técnica específica, preservando histórico, testes e autoria.

O PR atual permanece em rascunho para revisão. Não há autorização implícita para mesclar na \`main\` ou publicar mudanças em produção.
