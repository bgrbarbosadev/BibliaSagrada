# 🖥️ Bíblia Sagrada — Windows

Programa para Windows feito com **Electron**: exibe a mesma [aplicação web](../app/README.md) em janela própria,
funcionando sem internet e sem servidor. Visão geral: [README principal](../README.md).

<img src="../docs/imagens/leitura.png" alt="Tela de leitura" width="780" />

## 📑 Sumário

- [Tecnologias](#-tecnologias)
- [Arquitetura](#-arquitetura)
- [Requisitos](#-requisitos)
- [Montando o ambiente](#-montando-o-ambiente)
- [Gerando o instalador](#-gerando-o-instalador)
- [Instalando](#-instalando)
- [Estrutura de pastas](#-estrutura-de-pastas)
- [Onde ficam os dados](#-onde-ficam-os-dados)

## 🧪 Tecnologias

| Tecnologia | Versão | Para quê |
|---|---|---|
| **Electron** | 45 | Janela do programa |
| **electron-builder** | 26 | Instalador NSIS (x64) |
| **Aplicação web** | `app/dist` | Interface |
| **ffmpeg-static** | 5 | Comprimir as músicas do pacote |

## 🏗️ Arquitetura

```mermaid
flowchart LR
  subgraph MAIN["⚙️ Processo principal (main.cjs)"]
    PROTO["protocolo app://<br/>serve os arquivos locais"]
    WIN["janela única"]
    EXT["links externos"]
  end

  subgraph REN["🖼️ Renderer (sandbox)"]
    WEB["Aplicação web"]
  end

  RES[("resources/www<br/>cópia de app/dist")]
  LS[("localStorage<br/>notas e marcações")]

  WIN --> WEB
  WEB -->|"app://biblia/…"| PROTO --> RES
  WEB <--> LS
  WEB -->|"WhatsApp · e-mail"| EXT --> SO["🪟 Programa padrão do Windows"]
```

| Decisão | Motivo |
|---|---|
| Protocolo próprio `app://` | Mantém os caminhos e as rotas da versão web sem precisar de servidor |
| `sandbox` e `contextIsolation` | A interface não tem acesso ao Node.js |
| Instância única | Abrir de novo apenas traz a janela para a frente |

## 🧰 Requisitos

| Item | Versão | Observação |
|---|---|---|
| **Windows** | 10 ou superior, 64 bits | |
| **Node.js** | 22.12 ou superior | |
| **Internet** | na primeira vez | Para baixar o Electron e as ferramentas do instalador |

## 🚀 Montando o ambiente

```powershell
git clone https://github.com/bgrbarbosadev/BibliaSagrada.git
cd BibliaSagrada\app
npm ci
cd ..\desktop
npm ci
```

Para testar sem gerar o instalador:

```powershell
npm --prefix ..\app run build
npm start
```

## 🏭 Gerando o instalador

Dentro de `desktop`:

```powershell
npm run instalador
```

O comando compila a aplicação web, comprime as músicas e empacota tudo. Resultado:

```
desktop\dist\BibliaSagrada-Instalador-1.0.0.exe
```

O instalador tem centenas de MB e **não deve ir para o Git** (a pasta `dist/` já é ignorada). Para distribuí-lo,
use por exemplo a área *Releases* do GitHub.

## 💿 Instalando

1. Execute o instalador.
2. Como ele não tem assinatura digital, o Windows pode mostrar *"O Windows protegeu o computador"*:
   clique em **Mais informações → Executar assim mesmo**.
3. Escolha a pasta. Um atalho **Bíblia Sagrada** é criado na área de trabalho.

## 🗂️ Estrutura de pastas

```
desktop/
├── main.cjs          Processo principal
├── package.json      Dependências e configuração do instalador
├── build/icon.png    Ícone do programa
└── dist/             Saída (fora do Git)
```

## 💾 Onde ficam os dados

Notas, marcações e preferências ficam no perfil do usuário do Windows, normalmente em
`%APPDATA%\Bíblia Sagrada`. Eles não são compartilhados com o navegador nem com o celular.
