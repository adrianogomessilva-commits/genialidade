# GENIALIDADE — GLOBAL TECHNOLOGY & SECURITY SYSTEM

Projeto independente que reúne as frentes **GENIALIDADE**, **GENIALIDADESYSTEM** e **GENIALIDADE PRODUÇÕES**.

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
├── pesquisas/
│   └── era-do-gelo/            # Economia mundial, criptoativos e riscos da IA
│       ├── README.md
│       ├── PESQUISA-INICIAL-2026-12-21.md
│       ├── METODOLOGIA.md
│       ├── FONTES.md
│       └── PLANO-DE-TRABALHO.md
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
- O GitHub Actions executa verificações em pushes e pull requests: links e recursos locais, âncoras, texto alternativo de imagens, links externos seguros, política CSP e sintaxe dos arquivos JavaScript.

O site continua estático e a calculadora processa os dados no próprio navegador. Essas proteções reduzem riscos, mas não substituem revisões regulares nem garantem segurança absoluta.

## Identidade e autoria

**GENIALIDADE**  
GLOBAL TECHNOLOGY & SECURITY SYSTEM

Projeto independente idealizado por **Adriano Gomes Da Silva**.

Contato institucional: [WhatsApp](https://wa.me/5511988446539)

---

© GENIALIDADE. Conteúdo e projetos apresentados conforme seu estágio efetivo de desenvolvimento.

## Quinta Revolução Industrial — programa GENIALIDADE

A área GENIALIDADESYSTEM já apresenta a identidade institucional **GENIALIDADE — Quinta Revolução**. O ecossistema está estruturando uma iniciativa própria para a **Quinta Revolução Industrial**, com a GENIALIDADESYSTEM como frente de tecnologia, sistemas, segurança digital, dados e prototipagem.

O programa está em preparação documental no GENIALIDADE-PRATA. Seu repositório independente ainda aguarda criação. A participação será desenvolvida por escopos verificáveis, sem anunciar integração, parceria, data global ou resultado ainda não confirmado.

A GENIALIDADE PRODUÇÕES poderá contribuir com comunicação, arte e conteúdos criativos, preservando sua finalidade própria.


## Pesquisa GENIALIDADE — A Era do Gelo

Observatório com duas frentes principais — Era do Gelo das Criptomoedas e Era do Gelo da Economia Mundial — e uma investigação sobre a possível relação entre elas. A manchete de pesquisa pergunta se uma crise maior que 1929 é fato, atribuição ou cenário possível.

**[Abrir a pesquisa e a documentação](pesquisas/era-do-gelo/README.md)**

A pesquisa está em desenvolvimento na branch `research/era-do-gelo-2026`; não altera a versão de produção.
