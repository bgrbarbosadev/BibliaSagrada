<div align="center">

# ✝️ Bíblia Sagrada

**Leia, ouça, marque, anote e compartilhe a Palavra — no navegador, no Android e no Windows.**

![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white)
![Capacitor](https://img.shields.io/badge/Capacitor-8-119EFF?logo=capacitor&logoColor=white)
![Electron](https://img.shields.io/badge/Electron-45-47848F?logo=electron&logoColor=white)
![Plataformas](https://img.shields.io/badge/plataformas-Web%20%7C%20Android%20%7C%20Windows-0078D6)

<img src="docs/imagens/leitura.png" alt="Tela de leitura com marcações" width="780" />

</div>

---

## 📑 Sumário

- [Os aplicativos](#-os-aplicativos)
- [O que a aplicação faz](#-o-que-a-aplicação-faz)
- [Arquitetura](#-arquitetura)
- [Começo rápido](#-começo-rápido)
- [Estrutura do repositório](#-estrutura-do-repositório)
- [Direitos autorais](#-direitos-autorais)
- [Desenvolvedor](#-desenvolvedor)

---

## 📦 Os aplicativos

Um único código de interface, empacotado de três formas. Cada uma tem o seu guia de montagem do ambiente:

| Aplicativo | Tecnologia | Guia |
|---|---|---|
| 🌐 **Web** (navegador) | React + TypeScript + Vite | **[app/README.md](app/README.md)** |
| 📱 **Android** (APK) | Capacitor + Gradle | **[app/android/README.md](app/android/README.md)** |
| 🖥️ **Windows** (instalador) | Electron + electron-builder | **[desktop/README.md](desktop/README.md)** |

---

## ✨ O que a aplicação faz

| | Recurso |
|---|---|
| 📖 | **Bíblia** em várias versões: ARC, ARA, AA, NVI, NAA, NTLH, KJV, Reina-Valera, hebraico e grego |
| ⚖️ | **Comparar** duas versões lado a lado e escolher um intervalo de versículos |
| 🔊 | **Leitura em voz alta** com voz feminina ou masculina e cinco velocidades |
| 🖍️ | **Canetinha** para grifar palavras e trechos com mouse, dedo ou caneta, e **borracha** para apagar |
| 🎨 | **Marca-texto** com cor à escolha; a letra se ajusta ao fundo |
| 📝 | **Notas** sobre versículos ou trechos, com edição e exclusão |
| 📤 | **Compartilhar** versículos e notas como imagem, com referência e versão |
| 🌄 | **Temas** de fundo, música ambiente e planos de leitura |

<details>
<summary><b>Ver mais telas</b></summary>
<br />

| Menu | Compartilhar |
|:--:|:--:|
| <img src="docs/imagens/menu.png" width="380" /> | <img src="docs/imagens/compartilhar.png" width="380" /> |

| Marca-texto | Celular |
|:--:|:--:|
| <img src="docs/imagens/marca-texto.png" width="380" /> | <img src="docs/imagens/celular.png" width="190" /> |

</details>

---

## 🏗️ Arquitetura

Não há servidor nem banco de dados: os textos bíblicos são arquivos JSON que acompanham o aplicativo, e as escolhas do
usuário ficam no próprio aparelho.

```mermaid
flowchart TB
  UI["🖼️ Interface única<br/>app/src (React + TypeScript)"]
  DADOS[("📚 app/public<br/>Bíblias JSON · imagens · músicas")]
  LOCAL[("💾 localStorage<br/>notas · marcações · preferências")]

  UI -->|"fetch"| DADOS
  UI <-->|"Zustand persist"| LOCAL

  UI --> BUILD["⚙️ Vite build<br/>app/dist"]
  DADOS --> BUILD

  BUILD --> WEB["🌐 Web<br/>navegador"]
  BUILD --> AND["📱 Android<br/>Capacitor → APK"]
  BUILD --> WIN["🖥️ Windows<br/>Electron → instalador"]
```

---

## 🚀 Começo rápido

Requisitos para a versão web: **Node.js 22.12 ou superior** e **Git**.

```bash
git clone https://github.com/bgrbarbosadev/BibliaSagrada.git
cd BibliaSagrada/app
npm ci
npm run dev
```

Abra o endereço mostrado no terminal (normalmente `http://localhost:5173`).

---

## 🗂️ Estrutura do repositório

```
app/                    Aplicação web (base de tudo)
├── src/                Código da interface
├── public/             Bíblias (data/), imagens e músicas
├── scripts/            Compressão das músicas para os pacotes
└── android/            Projeto Android (Capacitor)
desktop/                Aplicativo e instalador do Windows (Electron)
scripts/                Importação dos textos bíblicos
docs/imagens/           Capturas usadas nos READMEs
```

---

## ©️ Direitos autorais

**Copyright © 2026 Bruno Gaspar Romeiro Barbosa. Todos os direitos reservados.**

O código-fonte deste repositório não está licenciado para uso, cópia ou redistribuição por terceiros sem autorização.

**Textos bíblicos** — cada tradução pertence aos seus detentores. Versões como ARC, ARA, NAA, NTLH e NVI são protegidas
por direitos autorais; quem distribuir o aplicativo ou os arquivos de `app/public/data` é responsável por possuir
autorização para usá-las.

**Imagens e músicas** — o uso fora deste projeto depende dos respectivos direitos.

---

## 👨‍💻 Desenvolvedor

**Bruno Gaspar Romeiro Barbosa**

| | |
|---|---|
| 📞 WhatsApp | [(24) 98854-9631](https://wa.me/5524988549631) |
| ✉️ E-mail | [bgrbarbosa.dev@gmail.com](mailto:bgrbarbosa.dev@gmail.com) |

<div align="center">
<sub>Feito para servir à igreja com excelência. 🙏</sub>
</div>
