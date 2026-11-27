# 🌐 Bíblia Sagrada — Web

Aplicação de página única que roda no navegador. É a **base** das versões [Android](android/README.md) e
[Windows](../desktop/README.md). Visão geral do projeto: [README principal](../README.md).

<img src="../docs/imagens/leitura.png" alt="Tela de leitura" width="780" />

## 📑 Sumário

- [Tecnologias](#-tecnologias)
- [Arquitetura](#-arquitetura)
- [Requisitos](#-requisitos)
- [Montando o ambiente](#-montando-o-ambiente)
- [Scripts](#-scripts)
- [Estrutura de pastas](#-estrutura-de-pastas)
- [Textos bíblicos](#-textos-bíblicos)
- [Onde ficam os dados](#-onde-ficam-os-dados)
- [Problemas comuns](#-problemas-comuns)

## 🧪 Tecnologias

| Tecnologia | Versão | Para quê |
|---|---|---|
| **React** | 18.3 | Interface |
| **TypeScript** | 5 | Tipagem |
| **Vite** | 5.4 | Servidor de desenvolvimento e build |
| **Tailwind CSS** | 3.4 | Estilos |
| **Zustand** | 4.5 | Estado e persistência local |
| **React Router** | 6 | Rotas `/ler/:versao/:livro/:capitulo` |
| **Web Speech API** | do navegador | Leitura em voz alta |
| **Canvas API** | do navegador | Imagem para compartilhar |

## 🏗️ Arquitetura

```mermaid
flowchart LR
  subgraph TELA["🖼️ Interface"]
    P["pages/<br/>ReaderPage"] --> C["components/<br/>cabeçalho · versículos · menus · janelas"]
    P --> H["hooks/<br/>useBibleData · usePenSelection"]
  end

  subgraph REGRAS["🧠 Regras e dados"]
    S["store/<br/>useReaderStore (Zustand)"]
    D["data/<br/>livros · versões · grifos · cores"]
    V["validators/"]
  end

  subgraph PLATAFORMA["🔌 Recursos da plataforma"]
    N["native/<br/>voz (Web Speech ou nativa)"]
    SH["share/<br/>imagem e compartilhamento"]
  end

  P --> S
  C --> S
  P --> D
  P --> V
  P --> N
  C --> SH

  H -->|"fetch /data/VERSAO/LIVRO.json"| J[("public/data")]
  S <--> L[("localStorage")]
```

**Fluxo de um grifo**

```
Arrastar sobre o texto → hooks/usePenSelection (posições) → data/highlights (palavras inteiras)
   → store.applyHighlight → localStorage → VerseItem pinta o trecho
```

| Pasta | Responsabilidade |
|---|---|
| `pages/` | Tela de leitura: junta estado, leitura em voz, seleção e janelas |
| `components/` | Peças visuais (cabeçalho, versículos, menu lateral, notas, marca-texto, compartilhamento) |
| `hooks/` | Carregamento dos textos e gesto de grifar |
| `store/` | Preferências, notas, marcações e grifos |
| `data/` | Livros, versões e funções puras (grifos, cores, referências) |
| `native/` | Voz feminina/masculina e adaptação da voz no Android |
| `share/` | Geração da imagem e envio |

## 🧰 Requisitos

| Item | Versão | Observação |
|---|---|---|
| **Node.js** | 22.12 ou superior | Testado com 22.13 |
| **npm** | 10 ou superior | Vem com o Node.js |
| **Git** | qualquer recente | Para clonar |
| **Navegador** | Chrome ou Edge recentes | Testado no Windows 10 |
| **Vozes em português** | opcional | Para ler em voz alta (no Windows: *Maria* e *Daniel*) |

## 🚀 Montando o ambiente

**1. Clonar**

```bash
git clone https://github.com/bgrbarbosadev/BibliaSagrada.git
cd BibliaSagrada/app
```

**2. Instalar as dependências** (respeita o `package-lock.json`)

```bash
npm ci
```

**3. Rodar em desenvolvimento** (recarrega sozinho)

```bash
npm run dev
```

**4. Gerar a versão de produção**

```bash
npm run build      # saída em app/dist
npm run preview    # serve a pasta dist para conferência
```

Para publicar, envie o conteúdo de `dist/` a um servidor de arquivos estáticos que devolva o `index.html` para rotas
desconhecidas (ex.: `/ler/ARC/GEN/1`). Abrir o `index.html` com duplo clique **não funciona**.

## 📜 Scripts

| Comando | O que faz |
|---|---|
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Confere os tipos e compila |
| `npm run preview` | Serve a versão compilada |
| `npm run apk` | Gera o APK (veja o [guia Android](android/README.md)) |

## 🗂️ Estrutura de pastas

```
app/
├── src/
│   ├── pages/          ReaderPage
│   ├── components/     Header, VerseList, Sidebar, NotesList, ShareModal…
│   ├── hooks/          useBibleData, usePenSelection
│   ├── store/          useReaderStore
│   ├── data/           booksIndex, versions, highlights, markColors
│   ├── native/         speechShim, voiceGender
│   ├── share/          shareImage, sendShare
│   ├── validators/ · types/
│   └── App.tsx · main.tsx · index.css
├── public/             data/ (Bíblias) · img/ · music/
├── scripts/            compress-dist.mjs
└── vite.config.ts · tailwind.config.js · tsconfig*.json
```

## 📖 Textos bíblicos

Cada livro é um arquivo em `public/data/<VERSÃO>/<LIVRO>.json`:

```json
{ "version": "ARC", "book": "GEN", "chapters": { "1": { "1": "No princípio…" } } }
```

As versões são cadastradas em `src/data/versions.ts`. Os scripts de importação ficam na raiz do repositório:

```bash
# a partir de arquivos locais pt_<versao>.json
node scripts/import-local-bibles.mjs "C:\caminho\dos\arquivos"

# baixando de repositórios públicos (informe a versão: KJV, RVR, GRK, HEB…)
node scripts/import-bible-data.mjs KJV
```

> ⚠️ Rodar `import-bible-data.mjs` **sem informar a versão** sobrescreve ARC, ARA e NVI com os textos da internet.

A opção *Aramaico (Peshitta)* está cadastrada, mas ainda não tem texto.

## 💾 Onde ficam os dados

Notas, marcações, grifos e preferências ficam no `localStorage` do navegador, na chave `biblia-reader-settings`.
Limpar os dados do navegador apaga tudo, e não há sincronização entre aparelhos.

## 🩺 Problemas comuns

| Sintoma | Causa provável |
|---|---|
| Voz masculina ou feminina soa igual | O aparelho tem só uma voz em português; o app apenas muda o tom |
| Não sai som | Instale uma voz em português no sistema |
| Texto não carrega | Falta o arquivo em `public/data` para a versão escolhida |
