# Genialidade Quântico & Atômico

Aplicativo educacional web estático, responsivo e sem backend. A mesma aplicação pode ser acessada individualmente pelo seu endereço próprio ou como módulo do portal GENIALIDADE System. Integra fundamentos de estrutura atômica e mecânica quântica por explicações, uma simulação quantitativa limitada, perguntas e uma oficina para estruturar hipóteses.


## Identidade visual e formas de acesso
- A arte aprovada para o site e o aplicativo está em `assets/genialidade-quantico-atomico.svg`; ela preserva a imagem oficial fornecida para este projeto.
- A página usa caminhos relativos para estilo, scripts e imagem, permitindo servir a pasta `educacao-quantica/` tanto em `/educacao-quantica/` no portal integrado quanto como raiz de uma publicação individual.
- A pasta inclui uma cópia da folha de acessibilidade em `acessibilidade.css`; no portal integrado, a página continua usando a folha compartilhada da raiz. Assim, a publicação individual não depende de arquivos externos à pasta.
- A pasta também contém uma cópia sincronizada de `_headers`; o validador exige que ela permaneça idêntica aos cabeçalhos compartilhados do portal, protegendo ambas as publicações com a mesma política.
- A entrada integrada pode ser ligada ao portal GENIALIDADE System; a entrada individual abre diretamente esta aplicação, sem separar ou duplicar seus módulos científicos.
- Para uma publicação individual no Cloudflare Pages, configure a pasta `educacao-quantica` como diretório de saída do site estático. A publicação integrada permanece no projeto existente, sob o caminho `/educacao-quantica/`.

## Hospedagem independente no Cloudflare Pages
- Projeto: `genialidade-quantico-atomico` (subdomínio reservado: `genialidade-quantico-atomico.pages.dev`).
- Repositório de origem: `adrianogomessilva-commits/genialidade`.
- Diretório raiz do projeto Pages: `/educacao-quantica`; diretório de saída: `.`; sem etapa de build, pois o aplicativo é estático.
- Filtro de alterações: `educacao-quantica/*`; somente a branch de desenvolvimento `feature/educacao-quantica-base-atomica` está habilitada para prévias.
- Publicações de produção estão desativadas neste projeto enquanto o PR #11 estiver em revisão. A branch `main` do repositório não foi modificada.
- A hospedagem integrada continua no projeto `genialidade-system`, em `/educacao-quantica/`; a hospedagem independente e a integrada compartilham o mesmo código-fonte.

## Conteúdo
- Estrutura atômica, orbitais e estados quânticos.
- Relação entre transições de energia, absorção/emissão e espectros.
- Simulador de transições em espécies hidrogenoides de um elétron: H, He+ e Li2+.
- Relações com espectroscopia, semicondutores, relógios atômicos, sensores e computação quântica.
- Quiz, roteiro para investigação e oficina de hipótese.
- Fontes de referência abertas e dados avaliados.

## Executar localmente
Na raiz do repositório:
```bash
python -m http.server 8000
```
Acesse http://localhost:8000/educacao-quantica/

## Modelo numérico e limites
Para uma espécie hidrogenoide, o aplicativo usa a aproximação não relativística:

```
E_n ≈ -13.605693122994 × Z² / n² eV
ΔE = E_final - E_inicial
E_fóton = |ΔE|
λ ≈ 1239.8419843320026 / E_fóton nm
```

A aproximação trata o núcleo como muito mais massivo que o elétron. Não inclui correção de massa reduzida, estrutura fina/hiperfina, efeitos relativísticos ou campos externos. Não se aplica a átomos neutros multieletrônicos, moléculas, sólidos ou a qualquer resultado experimental medido. O aplicativo identifica explicitamente o modelo e seus limites; valores de referência devem ser comparados com bases avaliadas como a NIST Atomic Spectra Database.

## Testes
Com Node.js 22 ou compatível:
```bash
node --test educacao-quantica/tests/*.test.js
```
Os testes cobrem emissão, absorção, escalonamento com Z², transições inválidas e a relação entre energia e comprimento de onda. O validador geral do repositório também executa essa suíte quando a pasta de testes está presente.

## Acessibilidade
A página utiliza a folha compartilhada `/acessibilidade.css`, link para saltar ao conteúdo principal, regiões semânticas, controles rotulados, abas com navegação por teclado e mensagens anunciadas por leitores de tela.

## Fontes de estudo e referência
- NIST, Atomic Spectra Database: https://www.nist.gov/pml/atomic-spectra-database
- OpenStax, University Physics Vol. 3, The Hydrogen Atom: https://openstax.org/books/university-physics-volume-3/pages/8-1-the-hydrogen-atom
- OpenStax, The Exclusion Principle and the Periodic Table: https://openstax.org/books/university-physics-volume-3/pages/8-4-the-exclusion-principle-and-the-periodic-table
- OpenStax, Band Theory of Solids: https://openstax.org/books/university-physics-volume-3/pages/9-5-band-theory-of-solids

## Integridade científica
O aplicativo é educacional e não reivindica descoberta científica própria. Uma descoberta exige hipótese testável, protocolo reprodutível, dados, incertezas, comparação com referências, revisão crítica e reprodução independente.

## Publicação
O conteúdo fica no caminho `/educacao-quantica/` do Cloudflare Pages existente. O desenvolvimento ocorre em branch e pull request; a `main` não deve ser alterada até a revisão e aprovação correspondentes.

## Tabela periódica e configurações eletrônicas
A tabela interativa cobre os primeiros 20 elementos, em átomos neutros e no estado fundamental. O diagrama representa a ocupação dos orbitais s e p usados até cálcio (4s), seguindo Aufbau, Pauli e Hund. Não deve ser extrapolado mecanicamente a todos os elementos: há exceções e interações mais complexas em blocos d e f.

Fonte didática:
- OpenStax, Chemistry 2e, 6.4 — Electronic Structure of Atoms (Electron Configurations): https://openstax.org/books/chemistry-2e/pages/6-4-electronic-structure-of-atoms-electron-configurations
