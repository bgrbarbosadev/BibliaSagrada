import { Capacitor } from '@capacitor/core'
import { TextToSpeech } from '@capacitor-community/text-to-speech'

// O WebView do Android não implementa a Web Speech API (speechSynthesis).
// No APK, expõe a mesma interface usando a voz nativa do aparelho.

interface NativeVoice {
  lang: string
  name?: string
  voiceURI?: string
  localService?: boolean
  index?: number // posição na lista do plugin, exigida pelo speak()
}

class NativeUtterance {
  lang = 'pt-BR'
  rate = 1
  pitch = 1
  voice: NativeVoice | null = null
  onstart: (() => void) | null = null
  onend: (() => void) | null = null
  onerror: (() => void) | null = null
  constructor(public text: string) {}
}

let queue: NativeUtterance[] = []
let running = false
let generation = 0
let stopping: Promise<unknown> = Promise.resolve()
// o plugin nunca responde a uma fala interrompida; cancel() libera a espera
let interrupt = () => {}

async function drain() {
  if (running) return
  running = true
  while (queue.length) {
    const utterance = queue.shift()!
    const current = generation
    await stopping
    if (current !== generation) continue
    utterance.onstart?.()
    try {
      await Promise.race([
        TextToSpeech.speak({
          text: utterance.text,
          lang: utterance.lang,
          rate: utterance.rate,
          pitch: utterance.pitch,
          voice: utterance.voice?.index,
        }),
        new Promise<void>(resolve => { interrupt = resolve }),
      ])
      if (current === generation) utterance.onend?.()
    } catch (error) {
      if (current !== generation) continue
      // desiste do restante, restaura o botão e informa o motivo
      const last = queue.pop() ?? utterance
      queue = []
      last.onerror?.()
      const reason = error instanceof Error ? error.message : String(error)
      window.alert(`Não foi possível ler em voz alta (${utterance.lang}): ${reason}

Verifique em Configurações > Conversão de texto em voz se há uma voz instalada para este idioma.`)
    }
  }
  running = false
}

export function installSpeechShim() {
  if (!Capacitor.isNativePlatform()) return

  const synthesis = {
    onvoiceschanged: null,
    getVoices: () => voices,
    speak(utterance: NativeUtterance) {
      queue.push(utterance)
      void drain()
    },
    cancel() {
      generation++
      queue = []
      interrupt()
      stopping = TextToSpeech.stop().catch(() => {})
    },
  }

  // idiomas disponíveis (sem index) + vozes do aparelho (com index)
  let voices: NativeVoice[] = []
  Promise.all([
    TextToSpeech.getSupportedLanguages()
      .then(({ languages }): NativeVoice[] => languages.map(lang => ({ lang })))
      .catch(() => []),
    TextToSpeech.getSupportedVoices()
      .then((result): NativeVoice[] => result.voices.map((v, index) => ({ ...v, index })))
      .catch(() => []),
  ]).then(([languages, installed]) => { voices = [...languages, ...installed] })

  Object.defineProperty(window, 'speechSynthesis', { value: synthesis, configurable: true })
  Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: NativeUtterance, configurable: true })
}
