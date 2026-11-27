export type VoiceGender = 'female' | 'male'

// Nem a Web Speech API nem o Android informam o gênero: reconhecemos pelo nome.
const KNOWN_VOICES: Record<VoiceGender, RegExp> = {
  female: /\b(female|maria|francisca|luciana|heloisa|thalita|zira|samantha|helena|laura|sabina|elvira)\b|google (português|us english|español)|pt-br-x-afs/i,
  male: /\b(male|daniel|antonio|antônio|felipe|ricardo|david|mark|guy|george|pablo|raul|raúl|jorge|alvaro|álvaro)\b|pt-br-x-ptd/i,
}

// Usado só quando não há voz do gênero escolhido no aparelho
const FALLBACK_PITCH: Record<VoiceGender, number> = { female: 1.15, male: 0.7 }

export function applyVoiceGender(utterance: SpeechSynthesisUtterance, voices: SpeechSynthesisVoice[], gender: VoiceGender) {
  const normalize = (lang: string) => lang.replace('_', '-').toLowerCase()
  const target = normalize(utterance.lang)
  const prefix = target.split('-')[0]
  // prioriza o mesmo país e vozes que funcionam sem internet
  const score = (v: SpeechSynthesisVoice) => (normalize(v.lang) === target ? 2 : 0) + (v.localService ? 1 : 0)

  const sameLanguage = voices
    .filter(v => normalize(v.lang).split('-')[0] === prefix)
    .sort((a, b) => score(b) - score(a))
  const match = sameLanguage.find(v => KNOWN_VOICES[gender].test(`${v.name ?? ''} ${v.voiceURI ?? ''}`))

  if (match) {
    utterance.voice = match
    return
  }
  utterance.pitch = FALLBACK_PITCH[gender]
  // vozes online costumam ignorar o tom, então prefere uma instalada
  const local = sameLanguage.find(v => v.localService && v.name)
  if (local) utterance.voice = local
}
