# 📱 Bíblia Sagrada — Android

APK gerado com **Capacitor**: a mesma [aplicação web](../README.md) roda dentro de um WebView, com plugins para os
recursos que o WebView não tem. Visão geral: [README principal](../../README.md).

<img src="../../docs/imagens/celular.png" alt="Tela no celular" width="260" />

## 📑 Sumário

- [Tecnologias](#-tecnologias)
- [Arquitetura](#-arquitetura)
- [Requisitos](#-requisitos)
- [Montando o ambiente](#-montando-o-ambiente)
- [Gerando o APK](#-gerando-o-apk)
- [Instalando no aparelho](#-instalando-no-aparelho)
- [Onde ficam os dados](#-onde-ficam-os-dados)
- [Problemas comuns](#-problemas-comuns)

## 🧪 Tecnologias

| Tecnologia | Versão | Para quê |
|---|---|---|
| **Capacitor** | 8 | Empacotar a aplicação web |
| `@capacitor-community/text-to-speech` | 8 | Leitura com a voz do Android |
| `@capacitor/share` + `@capacitor/filesystem` | 8 | Compartilhar a imagem |
| `@capacitor/app` | 8 | Integração com o ciclo de vida do Android |
| **Gradle** (wrapper) | 8.14.3 | Compilação |
| **ffmpeg-static** | 5 | Comprimir as músicas do pacote |

Identificador: `com.bibliasagrada.app` · Android mínimo: **7.0 (API 24)** · Alvo: **API 36**.

## 🏗️ Arquitetura

```mermaid
flowchart TB
  subgraph APK["📦 APK"]
    subgraph WV["WebView"]
      WEB["Aplicação web<br/>(app/dist)"]
      SHIM["native/speechShim<br/>imita a Web Speech API"]
      SEND["share/sendShare"]
    end
    subgraph PLG["🔌 Plugins Capacitor"]
      TTS["TextToSpeech"]
      FS["Filesystem"]
      SH["Share"]
    end
  end

  WEB --> SHIM --> TTS --> V["🔊 Vozes do Android"]
  WEB --> SEND --> FS
  SEND --> SH --> APPS["💬 WhatsApp, e-mail…"]
```

**Fluxo do build**

```
npm run build → compress-dist.mjs (músicas) → cap sync android → gradlew assembleDebug → app-debug.apk
```

## 🧰 Requisitos

| Item | Versão | Observação |
|---|---|---|
| **Windows** | 10 ou superior | O script `apk` usa `gradlew.bat` |
| **Node.js** | 22.12 ou superior | |
| **JDK** | **21** | O Java 25 não é aceito por esta versão do Gradle |
| **Android SDK** | plataforma 36, build-tools 36.0.0 | Pelo Android Studio ou pelas *command-line tools* |

## 🚀 Montando o ambiente

**1. Instalar o JDK 21** ([Adoptium](https://adoptium.net/), por exemplo).

**2. Instalar o Android SDK.** Com as *command-line tools*:

```powershell
sdkmanager "platform-tools" "platforms;android-36" "build-tools;36.0.0"
sdkmanager --licenses
```

**3. Informar o caminho do SDK** em `app/android/local.properties` (arquivo local, fora do Git):

```properties
sdk.dir=C:/Android/sdk
```

**4. Instalar as dependências**

```powershell
cd app
npm ci
```

## 🏭 Gerando o APK

No PowerShell, dentro de `app`:

```powershell
$env:JAVA_HOME = 'C:\caminho\do\jdk-21'
npm run apk
```

A primeira vez baixa o Gradle e as bibliotecas e demora mais. Resultado:

```
app\android\app\build\outputs\apk\debug\app-debug.apk
```

É um APK de **depuração**, próprio para instalar direto no aparelho. Para a Play Store é preciso gerar uma versão
assinada (*release*) com a sua própria chave. **Nunca versione o arquivo da chave nem a senha.**

## 📲 Instalando no aparelho

1. Copie o `app-debug.apk` para o celular ou tablet.
2. Abra o arquivo e permita a instalação de fontes desconhecidas.
3. Para atualizar, instale por cima da versão anterior.

## 💾 Onde ficam os dados

Notas, marcações e preferências ficam no armazenamento interno do aplicativo. **Desinstalar apaga tudo.**
Os dados não são compartilhados com a versão web nem com a do Windows.

## 🩺 Problemas comuns

| Sintoma | O que fazer |
|---|---|
| Erro de versão do Java no Gradle | Aponte `JAVA_HOME` para o JDK 21 |
| `SDK location not found` | Confira o `local.properties` |
| Não lê em voz alta | Em *Configurações → Conversão de texto em voz*, instale a voz em português |
| Dedo não pinta o texto | Ligue o botão **Caneta**; comece o movimento para o lado |
| Alterei o código e o APK não mudou | Use `npm run apk`, que recompila e sincroniza antes do Gradle |
