import { useEffect, useRef, useState } from 'react'
import { Capacitor } from '@capacitor/core'
import { useParams, useSearchParams, useNavigate } from 'react-router-dom'
import { getBook } from '../data/booksIndex'
import { VERSIONS, DEFAULT_VERSION } from '../data/versions'
import { getValidVersion, getValidChapter } from '../validators/stateValidator'
import { useBibleData } from '../hooks/useBibleData'
import { useReaderStore, MIN_FONT_SIZE, MAX_FONT_SIZE } from '../store/useReaderStore'
import { getCompatibleVersions } from '../validators/stateValidator'
import { BG_THEMES } from '../components/Sidebar'
import Header from '../components/Header'
import VerseList from '../components/VerseList'
import AlignedComparison from '../components/AlignedComparison'
import Sidebar from '../components/Sidebar'
import MusicPlayer from '../components/MusicPlayer'
import NoteModal from '../components/NoteModal'
import ShareModal from '../components/ShareModal'
import HighlighterModal from '../components/HighlighterModal'
import { overlaps, subtractPieces, widenForErase, type Piece } from '../data/highlights'
import { DEFAULT_MARK_COLOR } from '../data/markColors'
import Credits from '../components/Credits'
import type { ShareContent } from '../share/shareImage'
import { noteReference } from '../data/noteReference'
import { applyVoiceGender, type VoiceGender } from '../native/voiceGender'

const SPEECH_RATES = [0.5, 0.75, 1.0, 1.3, 1.6]   // índices 0–4 → chave -2 a +2
const LANG_MAP: Record<string, string> = {
  'pt-BR': 'pt-BR', 'en': 'en-US', 'es': 'es-ES',
  'he': 'he-IL', 'el': 'el-GR', 'arc': 'pt-BR',
}

// Carrega vozes de forma assíncrona e cacheia
let cachedVoices: SpeechSynthesisVoice[] = []
function loadVoices(): Promise<SpeechSynthesisVoice[]> {
  return new Promise(resolve => {
    const voices = window.speechSynthesis.getVoices()
    if (voices.length) { cachedVoices = voices; resolve(voices); return }
    window.speechSynthesis.onvoiceschanged = () => {
      cachedVoices = window.speechSynthesis.getVoices()
      resolve(cachedVoices)
    }
    // fallback: se onvoiceschanged não disparar em 1s, usa o que tiver
    setTimeout(() => resolve(window.speechSynthesis.getVoices()), 1000)
  })
}

function resolveSpeechLang(voices: SpeechSynthesisVoice[], language: string): string {
  const target = LANG_MAP[language] ?? language
  if (!target) return navigator.language || 'pt-BR'
  if (!voices.length) return target
  const prefix = target.split('-')[0].toLowerCase()
  const hasVoice = voices.some(v => v.lang.toLowerCase().startsWith(prefix))
  // sem voz nativa, usa a voz padrão do sistema (sempre fala algo)
  return hasVoice ? target : (navigator.language || 'pt-BR')
}
const VOICE_OPTIONS: { key: VoiceGender; label: string; icon: string }[] = [
  { key: 'female', label: 'Feminina',  icon: '♀' },
  { key: 'male',   label: 'Masculina', icon: '♂' },
]
const SPEED_OPTIONS = [
  { key: -2, label: 'Muito lenta' },
  { key: -1, label: 'Lenta' },
  { key:  0, label: 'Normal' },
  { key:  1, label: 'Rápida' },
  { key:  2, label: 'Muito rápida' },
]

export default function ReaderPage() {
  const { version = DEFAULT_VERSION, book: bookId = 'GEN', chapter: chapterParam = '1' } = useParams()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()

  const { isCompareMode, toggleCompareMode, bgTheme, readPages, toggleReadPage, fontSize, increaseFontSize, decreaseFontSize, voiceGender, setVoiceGender, addNote, markedVerses, setMarkedVerses, highlights, applyHighlight, penColor, markColors } = useReaderStore()
  const [compareVersion, setCompareVersion] = useState<string | null>(null)
  const [compareModalOpen, setCompareModalOpen] = useState(false)
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [speakingVerse, setSpeakingVerse] = useState<number | null>(null)
  const [speechRate, setSpeechRate] = useState(0)
  const [speedMenuOpen, setSpeedMenuOpen] = useState(false)
  const [voiceDialogOpen, setVoiceDialogOpen] = useState(false)
  const [verseFrom, setVerseFrom] = useState(1)
  const [verseTo, setVerseTo] = useState<number | null>(null) // null: até o fim do capítulo
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [selectedVerses, setSelectedVerses] = useState<number[]>([])
  const [noteModalOpen, setNoteModalOpen] = useState(false)
  const [shareContent, setShareContent] = useState<ShareContent | null>(null)
  const [highlighterOpen, setHighlighterOpen] = useState(false)
  const [eraser, setEraser] = useState(false)
  const [penMode, setPenMode] = useState(false)
  const [textSelection, setTextSelection] = useState<Piece[]>([])
  const scrollRef = useRef<HTMLDivElement>(null)
  const speakingStateRef = useRef({ isSpeaking: false, speakingVerse: null as number | null })
  const restartVerseRef = useRef<number | null>(null)
  const speechRateRef = useRef(0)
  // identifica a leitura atual: eventos de falas canceladas chegam atrasados no navegador
  const speechRunRef = useRef(0)

  const chapter = Number(chapterParam) || 1
  const verseParam = searchParams.get('verse')
  const highlightVerse = verseParam ? Number(verseParam) : null

  const bookMeta = getBook(bookId)
  const versionMeta = VERSIONS.find(v => v.id === version)

  // memoriza livro, capítulo e versão para a próxima abertura
  const setLastLocation = useReaderStore(s => s.setLastLocation)
  useEffect(() => {
    if (!bookMeta || getValidVersion(version, bookId) !== version || getValidChapter(chapter, bookId) !== chapter) return
    setLastLocation({ version, bookId, chapter })
  }, [version, bookId, chapter, bookMeta, setLastLocation])

  useEffect(() => {
    if (!bookMeta) {
      navigate('/ler/ARC/GEN/1', { replace: true })
      return
    }

    const safeVersion = getValidVersion(version, bookId)
    const safeChapter = getValidChapter(chapter, bookId)

    if (safeVersion !== version || safeChapter !== chapter) {
      const verse = verseParam ? `?verse=${verseParam}` : ''
      navigate(`/ler/${safeVersion}/${bookId}/${safeChapter}${verse}`, { replace: true })
    }
  }, [version, bookId, chapter, bookMeta, navigate, verseParam])

  useEffect(() => {
    window.speechSynthesis.cancel()
    setIsSpeaking(false)
    setSpeakingVerse(null)
    setVoiceDialogOpen(false)
    setVerseFrom(1)
    setVerseTo(null)
    scrollRef.current?.scrollTo({ top: 0 })
    setSelectedVerses([])
    setNoteModalOpen(false)
    setShareContent(null)
    setTextSelection([])
  }, [bookId, chapter])

  // as posições do grifo não valem para o texto de outra versão
  useEffect(() => { setTextSelection([]) }, [version])

  // sem seleção, a paleta não deve reaparecer aberta na próxima
  useEffect(() => {
    return () => { window.speechSynthesis.cancel() }
  }, [])

  // A fila de voz é do navegador/aparelho: sem cancelar, continua falando após fechar
  useEffect(() => {
    function stop() {
      speechRunRef.current++
      restartVerseRef.current = null
      window.speechSynthesis.cancel()
      setIsSpeaking(false)
      setSpeakingVerse(null)
    }
    // no app, sair da tela já interrompe; no navegador, trocar de aba não interrompe
    function stopIfHidden() {
      if (Capacitor.isNativePlatform() && document.hidden) stop()
    }
    window.addEventListener('pagehide', stop)
    window.addEventListener('beforeunload', stop)
    document.addEventListener('visibilitychange', stopIfHidden)
    return () => {
      window.removeEventListener('pagehide', stop)
      window.removeEventListener('beforeunload', stop)
      document.removeEventListener('visibilitychange', stopIfHidden)
    }
  }, [])

  // Mantém refs sincronizados para leitura em effects sem deps desnecessários
  speakingStateRef.current = { isSpeaking, speakingVerse }
  speechRateRef.current = speechRate

  // Ao trocar versão: cancela e guarda verso atual para reiniciar
  useEffect(() => {
    const { isSpeaking: wasPlaying, speakingVerse: verse } = speakingStateRef.current
    if (!wasPlaying) return
    restartVerseRef.current = verse
    window.speechSynthesis.cancel()
    setIsSpeaking(false)
    setSpeakingVerse(null)
  }, [version]) // eslint-disable-line react-hooks/exhaustive-deps

  const { data, loading, error } = useBibleData(version, bookId)

  // O destaque da passagem aberta (?verse=N) é só para localizá-la: some depois de 3 s
  useEffect(() => {
    if (!data || highlightVerse === null) return
    const timer = setTimeout(() => navigate(`/ler/${version}/${bookId}/${chapter}`, { replace: true }), 3000)
    return () => clearTimeout(timer)
  }, [data, highlightVerse, version, bookId, chapter, navigate])

  // Reinicia áudio após troca de versão quando novos dados chegam
  useEffect(() => {
    const fromVerse = restartVerseRef.current
    if (fromVerse === null || !data || !versionMeta) return
    const chData = data.chapters[String(chapter)]
    if (!chData) return
    restartVerseRef.current = null
    const entries = Object.entries(chData)
      .sort(([a], [b]) => Number(a) - Number(b))
      .filter(([n]) => Number(n) >= fromVerse)
    const language = versionMeta.language
    const rate = speechRateRef.current
    setIsSpeaking(true)
    const run = ++speechRunRef.current
    loadVoices().then(voices => {
      const resolvedLang = resolveSpeechLang(voices, language)
      entries.forEach(([num, text], idx) => {
        const utt = new SpeechSynthesisUtterance(text)
        utt.lang = resolvedLang
        utt.rate = SPEECH_RATES[rate + 2]
        applyVoiceGender(utt, voices, useReaderStore.getState().voiceGender)
        utt.onstart = () => { if (run === speechRunRef.current) setSpeakingVerse(Number(num)) }
        if (idx === entries.length - 1) {
          const finish = () => { if (run === speechRunRef.current) { setIsSpeaking(false); setSpeakingVerse(null) } }
          utt.onend = finish
          utt.onerror = finish
        }
        window.speechSynthesis.speak(utt)
      })
    })
  }, [data]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!bookMeta || !versionMeta) return null

  const rtl = versionMeta.direction === 'rtl'
  const chapterData = data?.chapters[String(chapter)]
  const totalVerses = chapterData ? Object.keys(chapterData).length : 0

  const lastVerse = verseTo ?? totalVerses
  const filteredChapterData = chapterData && (verseFrom > 1 || lastVerse < totalVerses)
    ? Object.fromEntries(
        Object.entries(chapterData).filter(([n]) => {
          const num = Number(n)
          return num >= verseFrom && num <= lastVerse
        })
      ) as typeof chapterData
    : chapterData

  const theme = BG_THEMES.find(t => t.id === bgTheme)!

  // versículos marcados visíveis neste capítulo
  const markedHere = Object.keys(filteredChapterData ?? {})
    .map(Number)
    .filter(v => markedVerses.includes(`${bookId}/${chapter}/${v}`))

  // a ação vale para o trecho grifado ou para os versículos inteiros selecionados
  const isExcerpt = textSelection.length > 0
  const actionVerses = isExcerpt ? textSelection.map(p => p.verse) : [...selectedVerses].sort((a, b) => a - b)
  const excerpt = isExcerpt
    ? textSelection.map(p => chapterData?.[String(p.verse)]?.slice(p.start, p.end) ?? '').join(' ')
    : undefined
  const selectionHasMark = isExcerpt
    ? textSelection.some(p => highlights.some(h => h.version === version && h.bookId === bookId && h.chapter === chapter && overlaps(h, p)))
    : selectedVerses.some(v => markedHere.includes(v))

  function clearSelection() {
    setSelectedVerses([])
    setTextSelection([])
  }

  function handleMarkSelection(color: string | null) {
    if (isExcerpt) applyHighlight(version, bookId, chapter, textSelection, color)
    else setMarkedVerses(bookId, chapter, selectedVerses, color)
    clearSelection()
  }

  // apaga só o trecho tocado; uma linha marcada inteira vira grifos no restante dela
  function handleErase(pieces: Piece[]) {
    const widened = pieces.map(p => widenForErase(p, chapterData?.[String(p.verse)] ?? ''))
    for (const { verse } of widened) {
      if (!markedHere.includes(verse)) continue
      const color = markColors[`${bookId}/${chapter}/${verse}`] ?? DEFAULT_MARK_COLOR
      const whole = { version, bookId, chapter, color, verse, start: 0, end: chapterData?.[String(verse)]?.length ?? 0 }
      // preserva os grifos de outras cores já feitos sobre a linha
      const gaps = subtractPieces([whole], version, bookId, chapter,
        highlights.filter(h => h.version === version && h.bookId === bookId && h.chapter === chapter && h.verse === verse))
      applyHighlight(version, bookId, chapter, gaps, color)
      setMarkedVerses(bookId, chapter, [verse], null)
    }
    applyHighlight(version, bookId, chapter, widened, null)
  }

  function shareSelection() {
    if (!isExcerpt) return shareVerses(selectedVerses)
    setShareContent({
      body: `“${excerpt}”`,
      reference: noteReference(bookId, chapter, actionVerses),
      version: `${version} — ${versionMeta!.name}`,
      rtl,
    })
  }

  function shareVerses(verses: number[]) {
    const sorted = [...verses].sort((a, b) => a - b)
    setShareContent({
      body: sorted.map(v => `${v} ${chapterData?.[String(v)] ?? ''}`).join('\n'),
      reference: noteReference(bookId, chapter, sorted),
      version: `${version} — ${versionMeta!.name}`,
      rtl,
    })
  }

  // aparência comum dos itens da barra de ferramentas
  const itemCls = 'flex flex-col items-center justify-center gap-1 min-w-[4.25rem] px-1.5 py-1.5 rounded-xl'
  const buttonCls = `${itemCls} transition-colors ${theme.isDark ? 'hover:bg-white/10' : 'hover:bg-black/5 dark:hover:bg-white/10'}`
  const activeCls = 'bg-amber-500/15 text-amber-600'


  async function queueVerses(
    entries: [string, string][],
    rate: number,
    lang: string
  ) {
    const run = ++speechRunRef.current
    const voices = await loadVoices()
    const resolvedLang = resolveSpeechLang(voices, lang)
    entries.forEach(([num, text], idx) => {
      const utterance = new SpeechSynthesisUtterance(text)
      utterance.lang = resolvedLang
      utterance.rate = SPEECH_RATES[rate + 2]
      applyVoiceGender(utterance, voices, useReaderStore.getState().voiceGender)
      utterance.onstart = () => { if (run === speechRunRef.current) setSpeakingVerse(Number(num)) }
      if (idx === entries.length - 1) {
        const finish = () => { if (run === speechRunRef.current) { setIsSpeaking(false); setSpeakingVerse(null) } }
        utterance.onend = finish
        utterance.onerror = finish
      }
      window.speechSynthesis.speak(utterance)
    })
  }

  async function handleToggleSpeech() {
    if (isSpeaking) {
      window.speechSynthesis.cancel()
      setIsSpeaking(false)
      setSpeakingVerse(null)
      return
    }
    setVoiceDialogOpen(true)
  }

  async function startSpeech(gender: VoiceGender) {
    setVoiceDialogOpen(false)
    setVoiceGender(gender)
    if (isCompareMode) {
      setCompareVersion(null)
      toggleCompareMode()
    }
    if (!filteredChapterData) return
    const verses = Object.entries(filteredChapterData)
      .sort(([a], [b]) => Number(a) - Number(b))
    setIsSpeaking(true)
    await queueVerses(verses, speechRate, versionMeta?.language ?? 'pt-BR')
  }

  async function handleSelectSpeed(newRate: number) {
    setSpeechRate(newRate)
    setSpeedMenuOpen(false)
    await restartSpeech(newRate)
  }

  // Retoma do versículo atual com os novos ajustes
  async function restartSpeech(rate: number) {
    if (!isSpeaking || !filteredChapterData) return
    const fromVerse = speakingVerse ?? verseFrom
    window.speechSynthesis.cancel()
    const verses = Object.entries(filteredChapterData)
      .sort(([a], [b]) => Number(a) - Number(b))
      .filter(([num]) => Number(num) >= fromVerse)
    await queueVerses(verses, rate, versionMeta?.language ?? 'pt-BR')
  }

  function handleSelectCompareVersion(v: string) {
    setCompareVersion(v)
    setCompareModalOpen(false)
    if (!isCompareMode) toggleCompareMode()
  }

  function handleToggleCompare() {
    if (isCompareMode) {
      setCompareVersion(null)
    }
    toggleCompareMode()
  }

  return (
    <div
      className="h-screen flex flex-col overflow-hidden transition-all duration-500"
      style={theme.pageStyle}
    >
      <Header
        book={bookMeta}
        chapter={chapter}
        version={version}
        isDark={theme.isDark}
        headerBg={theme.headerBg}
        totalVerses={totalVerses}
        verseFrom={verseFrom}
        verseTo={lastVerse}
        onVerseFromChange={v => { setVerseFrom(v); if (v > lastVerse) setVerseTo(v) }}
        onVerseToChange={v => { setVerseTo(v); if (v < verseFrom) setVerseFrom(v) }}
        onSidebarOpen={() => setSidebarOpen(true)}
      />

      <div className="flex flex-1 min-h-0 w-full">

        {/* Área principal */}
        <main className="relative flex-1 min-w-0 flex flex-col min-h-0">
          {/* Barra de ferramentas — estática */}
          <div className={`flex-shrink-0 px-4 sm:px-6 pt-4 sm:pt-6 pb-3 border-b ${theme.border}`}>
            <div className="flex items-start justify-between gap-2 flex-wrap">
              <div className={`grid grid-cols-4 w-full sm:flex sm:flex-wrap sm:w-auto items-stretch gap-0.5 p-1 rounded-2xl border shadow-sm ${theme.border} ${theme.isDark ? 'bg-white/5' : 'bg-white/60 dark:bg-white/5'}`}>
                {/* Página lida */}
                <button
                  onClick={() => toggleReadPage(bookId, chapter)}
                  title={readPages.includes(`${bookId}/${chapter}`) ? 'Desmarcar como lido' : 'Marcar como lido'}
                  className={`${buttonCls} ${readPages.includes(`${bookId}/${chapter}`) ? activeCls : theme.subheading}`}
                >
                  {readPages.includes(`${bookId}/${chapter}`) ? (
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 my-1" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M5 3a2 2 0 0 0-2 2v16l7-3 7 3V5a2 2 0 0 0-2-2H5z"/>
                    </svg>
                  ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" className={`w-5 h-5 my-1`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 3a2 2 0 0 0-2 2v16l7-3 7 3V5a2 2 0 0 0-2-2H5z"/>
                    </svg>
                  )}
                  <span className="text-[11px] leading-none whitespace-nowrap">
                    Página lida
                  </span>
                </button>

                {/* Comparar versões */}
                <button
                  onClick={() => {
                    window.speechSynthesis.cancel()
                    setIsSpeaking(false)
                    setSpeakingVerse(null)
                    isCompareMode ? handleToggleCompare() : setCompareModalOpen(true)
                  }}
                  title={isCompareMode ? 'Fechar comparação' : 'Comparar versão'}
                  className={`${buttonCls} ${isCompareMode ? activeCls : theme.subheading}`}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 my-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10a2 2 0 002 2h2a2 2 0 002-2M9 7a2 2 0 012-2h2a2 2 0 012 2m0 10V7" />
                  </svg>
                  <span className="text-[11px] leading-none whitespace-nowrap">Comparar</span>
                </button>

                <span aria-hidden className={`hidden sm:block self-stretch my-2 mx-1 border-l ${theme.border}`} />

                {/* Tamanho da fonte */}
                <div className={itemCls}>
                  <div className="flex items-center h-7">
                    <button onClick={decreaseFontSize} disabled={fontSize <= MIN_FONT_SIZE} title="Diminuir fonte"
                      className={`p-1 rounded transition-colors disabled:opacity-30 ${theme.subheading} hover:opacity-80`}>
                      <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
                      </svg>
                    </button>
                    <span className={`text-xs w-5 text-center tabular-nums font-medium ${theme.subheading}`}>{fontSize}</span>
                    <button onClick={increaseFontSize} disabled={fontSize >= MAX_FONT_SIZE} title="Aumentar fonte"
                      className={`p-1 rounded transition-colors disabled:opacity-30 ${theme.subheading} hover:opacity-80`}>
                      <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                      </svg>
                    </button>
                  </div>
                  <span className={`text-[11px] leading-none ${theme.subheading}`}>Tamanho</span>
                </div>

                {/* Marca-texto: cores da letra e da marcação */}
                <button
                  onClick={() => setHighlighterOpen(true)}
                  title="Marca-texto"
                  className={`${buttonCls} ${theme.subheading}`}
                >
                  <span className="flex flex-col items-center justify-center h-7">
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 11l-5 5v4h4l5-5m-4-4l7-7 4 4-7 7m-4-4l4 4" />
                    </svg>
                    <span className="w-5 h-1.5 rounded-sm border border-black/20" style={{ backgroundColor: penColor }} />
                  </span>
                  <span className="text-[11px] leading-none whitespace-nowrap">Marca-texto</span>
                </button>

                {/* Caneta: pinta direto ao deslizar, com dedo, caneta ou mouse */}
                <button
                  onClick={() => { clearSelection(); setEraser(false); setPenMode(on => !on) }}
                  title="Caneta"
                  aria-pressed={penMode}
                  className={`${buttonCls} ${penMode ? activeCls : theme.subheading}`}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 my-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 21l1.500-5L16.500 4a2.100 2.100 0 013 3L7.500 19.500 3 21zM14 6.500l3.500 3.500" />
                  </svg>
                  <span className="text-[11px] leading-none whitespace-nowrap">Caneta</span>
                </button>

                {/* Borracha */}
                <button
                  onClick={() => { clearSelection(); setPenMode(false); setEraser(on => !on) }}
                  title="Borracha"
                  aria-pressed={eraser}
                  className={`${buttonCls} ${eraser ? activeCls : theme.subheading}`}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 my-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M20 20H8l-4.5-4.5a2 2 0 010-2.800l9-9a2 2 0 012.800 0l5 5a2 2 0 010 2.800L12 20M8 8.500l8 8" />
                  </svg>
                  <span className="text-[11px] leading-none whitespace-nowrap">Borracha</span>
                </button>

                <span aria-hidden className={`hidden sm:block self-stretch my-2 mx-1 border-l ${theme.border}`} />

                {/* Ler página */}
                <button
                  onClick={handleToggleSpeech}
                  disabled={!filteredChapterData}
                  title={isSpeaking ? 'Parar leitura' : 'Ler página em áudio'}
                  className={`${buttonCls} disabled:opacity-30 ${isSpeaking ? activeCls : theme.subheading}`}
                >
                  {isSpeaking ? (
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 my-1" viewBox="0 0 24 24" fill="currentColor">
                      <rect x="6" y="4" width="4" height="16" rx="1"/>
                      <rect x="14" y="4" width="4" height="16" rx="1"/>
                    </svg>
                  ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" className={`w-5 h-5 my-1`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M11 5L6 9H2v6h4l5 4V5z"/>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15.54 8.46a5 5 0 0 1 0 7.07"/>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19.07 4.93a10 10 0 0 1 0 14.14"/>
                    </svg>
                  )}
                  <span className="text-[11px] leading-none whitespace-nowrap">
                    {isSpeaking ? 'Pausar' : 'Ler página'}
                  </span>
                </button>

                {/* Velocidade de leitura */}
                <button
                  onClick={() => setSpeedMenuOpen(o => !o)}
                  title="Velocidade de leitura"
                  className={`${buttonCls} ${theme.subheading}`}
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 my-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 2a10 10 0 1 1 0 20A10 10 0 0 1 12 2zm0 0v10l4 2"/>
                  </svg>
                  <span className="text-[11px] leading-none whitespace-nowrap">
                    Velocidade
                  </span>
                </button>

                {/* Pergunta o tipo de voz ao mandar ler a página */}
                {voiceDialogOpen && (
                  <div className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-black/50 backdrop-blur-sm" onClick={() => setVoiceDialogOpen(false)}>
                    <div
                      role="dialog"
                      aria-label="Escolher a voz da leitura"
                      onClick={e => e.stopPropagation()}
                      className={`w-full max-w-xs rounded-2xl shadow-2xl p-5 flex flex-col gap-3 text-center ${theme.isDark ? 'bg-stone-900 text-white' : 'bg-white text-stone-800'}`}
                    >
                      <h3 className="text-base font-semibold">Qual voz deve ler a página?</h3>
                      <div className="grid grid-cols-2 gap-2">
                        {VOICE_OPTIONS.map(opt => (
                          <button
                            key={opt.key}
                            onClick={() => startSpeech(opt.key)}
                            className={`py-4 rounded-xl border-2 text-sm font-semibold transition-colors hover:bg-amber-500/10 ${voiceGender === opt.key ? 'border-amber-500 text-amber-600' : 'border-stone-400/40'}`}
                          >
                            <span aria-hidden className="block text-2xl leading-none mb-1">{opt.icon}</span>
                            {opt.label}
                          </button>
                        ))}
                      </div>
                      <button onClick={() => setVoiceDialogOpen(false)} className="text-sm opacity-60 hover:opacity-100">Cancelar</button>
                    </div>
                  </div>
                )}

                {/* Modal de velocidade */}
                {speedMenuOpen && (
                  <div
                    className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm"
                    onClick={() => setSpeedMenuOpen(false)}
                  >
                    <div
                      className={`w-full sm:w-72 rounded-t-2xl sm:rounded-2xl shadow-2xl border overflow-hidden ${
                        theme.isDark ? 'bg-stone-900 border-white/10' : 'bg-white border-stone-200'
                      }`}
                      onClick={e => e.stopPropagation()}
                    >
                      {/* Cabeçalho */}
                      <div className={`flex items-center justify-between px-5 py-4 border-b ${
                        theme.isDark ? 'border-white/10' : 'border-stone-100'
                      }`}>
                        <div className="flex items-center gap-2">
                          <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-amber-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 2a10 10 0 1 1 0 20A10 10 0 0 1 12 2zm0 0v10l4 2"/>
                          </svg>
                          <h3 className={`text-sm font-semibold ${theme.isDark ? 'text-white' : 'text-stone-800'}`}>
                            Velocidade de leitura
                          </h3>
                        </div>
                        <button
                          onClick={() => setSpeedMenuOpen(false)}
                          className={`p-1 rounded-lg transition-colors ${
                            theme.isDark ? 'text-white/40 hover:text-white hover:bg-white/10' : 'text-stone-400 hover:text-stone-600 hover:bg-stone-100'
                          }`}
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      </div>

                      {/* Opções */}
                      <div className="py-2">
                        {SPEED_OPTIONS.map(opt => (
                          <button
                            key={opt.key}
                            onClick={() => handleSelectSpeed(opt.key)}
                            className={`w-full flex items-center justify-between px-5 py-3.5 transition-colors ${
                              speechRate === opt.key
                                ? 'text-amber-500 font-semibold'
                                : theme.isDark
                                  ? 'text-white/80 hover:bg-white/10'
                                  : 'text-stone-700 hover:bg-stone-50'
                            }`}
                          >
                            <span className="text-base">{opt.label}</span>
                            {speechRate === opt.key && (
                              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                              </svg>
                            )}
                          </button>
                        ))}
                      </div>

                      {/* Espaço seguro mobile */}
                      <div className="h-4 sm:hidden" />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Conteúdo rolável */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 sm:px-6 py-4">
          {/* Modo comparação: grid alinhado por versículo */}
          {isCompareMode && compareVersion && filteredChapterData ? (
            <AlignedComparison
              mainChapter={filteredChapterData}
              mainVersionId={version}
              mainVersionName={versionMeta.name}
              compareVersionId={compareVersion}
              bookId={bookId}
              chapterNum={chapter}
              highlightVerse={highlightVerse}
              speakingVerse={speakingVerse}
              rtl={rtl}
              bodyClass={theme.body}
              theme={theme}
              onClose={handleToggleCompare}
            />
          ) : (
          <div className="flex flex-col md:flex-row gap-4 md:gap-6">
            {/* Versão única — card com cabeçalho */}
            {(() => {
              const colBorder = theme.isDark ? 'border-white/10'  : 'border-stone-200 dark:border-stone-700'
              const colHeader = theme.isDark ? 'bg-white/5'       : 'bg-stone-100 dark:bg-stone-800'
              const nameText  = theme.isDark ? 'text-white/80'    : 'text-stone-700 dark:text-stone-200'
              return (
                <div className={`flex-1 min-w-0 flex flex-col border rounded-xl overflow-hidden ${colBorder}`}>
                  <div className={`flex items-center gap-2 px-3 py-2 border-b ${colHeader} ${colBorder}`}>
                    <span className={`flex-1 text-xs font-medium ${nameText}`}>
                      {bookMeta.name} — {version} — {versionMeta.name}
                    </span>
                  </div>
                  <div className="flex-1 p-3 text-sm relative">
                    <img
                      src="/img/cristo.png"
                      alt=""
                      draggable={false}
                      className="absolute inset-0 w-full h-full object-cover opacity-25 pointer-events-none select-none"
                    />
                    {loading && (
                      <div className={`flex items-center justify-center py-20 ${theme.subheading}`}>
                        <svg className="animate-spin w-6 h-6 me-2" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                        </svg>
                        Carregando…
                      </div>
                    )}
                    {error && (
                      <div className="py-12 text-center">
                        <p className={`text-sm ${theme.subheading}`}>{error}</p>
                        <p className={`text-xs mt-1 opacity-60 ${theme.subheading}`}>
                          Adicione o arquivo <code className="font-mono">/public/data/{version}/{bookId}.json</code>
                        </p>
                      </div>
                    )}
                    {filteredChapterData && (
                      <VerseList
                        chapter={filteredChapterData}
                        highlightVerse={highlightVerse}
                        speakingVerse={speakingVerse}
                        rtl={rtl}
                        bodyClass={theme.body}
                        bookId={bookId}
                        chapterNum={chapter}
                        selectedVerses={selectedVerses}
                        onSelectionChange={verses => { setTextSelection([]); setSelectedVerses(verses) }}
                        version={version}
                        textSelection={textSelection}
                        onTextSelection={pieces => {
                          setSelectedVerses([])
                          if (penMode) applyHighlight(version, bookId, chapter, pieces, penColor)
                          else setTextSelection(pieces)
                        }}
                        paintColor={penMode ? penColor : undefined}
                        eraser={eraser}
                        onErase={handleErase}
                      />
                    )}
                  </div>
                </div>
              )
            })()}
          </div>
          )}

          <div className={`mt-8 flex justify-between items-center border-t pt-4 gap-2 ${theme.border}`}>
            {chapter > 1 ? (
              <button
                onClick={() => navigate(`/ler/${version}/${bookId}/${chapter - 1}`)}
                className={`flex items-center gap-1 text-sm transition-colors ${theme.navBtn}`}
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
                Capítulo {chapter - 1}
              </button>
            ) : <span />}

            {chapter < bookMeta.chapters && (
              <button
                onClick={() => navigate(`/ler/${version}/${bookId}/${chapter + 1}`)}
                className={`flex items-center gap-1 text-sm transition-colors ${theme.navBtn}`}
              >
                Capítulo {chapter + 1}
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </button>
            )}
          </div>
          </div>{/* fim área rolável */}

          {/* Sem seleção, oferece compartilhar os versículos marcados do capítulo */}
          {eraser && !isCompareMode && (
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-30 flex items-center rounded-full bg-stone-800 text-white shadow-lg whitespace-nowrap text-sm">
              <span className="ps-5 pe-3 py-3">Borracha: toque na palavra</span>
              <button onClick={() => setEraser(false)} className="ps-3 pe-5 py-3 font-semibold border-l border-white/30">
                Concluir
              </button>
            </div>
          )}

          {penMode && !isCompareMode && (
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-30 flex items-center rounded-full bg-stone-800 text-white shadow-lg whitespace-nowrap text-sm">
              <span className="flex items-center gap-2 ps-5 pe-3 py-3">
                <span aria-hidden className="w-4 h-4 rounded-full border-2 border-white" style={{ backgroundColor: penColor }} />
                Caneta: deslize no texto
              </span>
              <button onClick={() => setPenMode(false)} className="ps-3 pe-5 py-3 font-semibold border-l border-white/30">
                Concluir
              </button>
            </div>
          )}

          {!eraser && !penMode && actionVerses.length === 0 && markedHere.length > 0 && !isCompareMode && (
            <button
              onClick={() => shareVerses(markedHere)}
              className="absolute bottom-4 left-1/2 -translate-x-1/2 z-30 rounded-full bg-amber-500 text-white shadow-lg whitespace-nowrap px-5 py-3 text-sm font-semibold"
            >
              Compartilhar marcados ({markedHere.length})
            </button>
          )}

          {/* Botão suspenso: aparece quando há versículos selecionados */}
          {actionVerses.length > 0 && !isCompareMode && (
            <div className="absolute bottom-4 inset-x-2 z-30 flex flex-col items-center gap-2 pointer-events-none">
              <div className="pointer-events-auto flex flex-wrap items-center justify-center rounded-3xl bg-amber-500 text-white shadow-lg text-sm font-semibold">
                <button onClick={() => setNoteModalOpen(true)} className="px-4 py-3">
                  ✎ Criar nota{isExcerpt ? '' : ` (${selectedVerses.length})`}
                </button>
                <button onClick={() => handleMarkSelection(penColor)} className="flex items-center gap-2 px-4 py-3 border-l border-white/40">
                  <span aria-hidden className="w-4 h-4 rounded-full border-2 border-white" style={{ backgroundColor: penColor }} />
                  {isExcerpt ? 'Marcar trecho' : 'Marcar passagens selecionadas'}
                </button>
                {selectionHasMark && (
                  <button onClick={() => handleMarkSelection(null)} className="px-4 py-3 border-l border-white/40">
                    {isExcerpt ? 'Desmarcar trecho' : 'Desmarcar passagens selecionadas'}
                  </button>
                )}
                <button onClick={shareSelection} className="px-4 py-3 border-l border-white/40">
                  Compartilhar
                </button>
                <button
                  onClick={clearSelection}
                  title="Limpar seleção"
                  aria-label="Limpar seleção"
                  className="px-4 py-3 text-lg leading-none border-l border-white/40"
                >
                  ×
                </button>
              </div>
            </div>
          )}
        </main>

        <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      </div>

      {/* Rodapé: direitos autorais */}
      <footer className={`flex-shrink-0 border-t px-3 py-1.5 flex justify-center text-center ${theme.border}`}>
        <Credits className={theme.subheading} />
      </footer>
      <MusicPlayer />

      {highlighterOpen && <HighlighterModal theme={theme} onClose={() => setHighlighterOpen(false)} />}

      {shareContent && <ShareModal content={shareContent} theme={theme} onClose={() => setShareContent(null)} />}

      {noteModalOpen && actionVerses.length > 0 && (
        <NoteModal
          reference={noteReference(bookId, chapter, actionVerses)}
          passage={excerpt ? `“${excerpt}”` : actionVerses.map(v => `${v} ${chapterData?.[String(v)] ?? ''}`).join(' ')}
          theme={theme}
          onClose={() => setNoteModalOpen(false)}
          onSave={text => {
            addNote({ version, bookId, chapter, verses: actionVerses, excerpt, text })
            setNoteModalOpen(false)
            clearSelection()
          }}
        />
      )}

      {/* Modal de seleção de versão para comparar */}
      {compareModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
          onClick={() => setCompareModalOpen(false)}>
          <div className="bg-white dark:bg-stone-900 rounded-2xl shadow-xl w-full max-w-sm mx-4 overflow-hidden"
            onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-4 border-b border-stone-200 dark:border-stone-700">
              <h2 className="text-base font-semibold text-stone-800 dark:text-stone-100">Escolher versão para comparar</h2>
              <button onClick={() => setCompareModalOpen(false)} className="text-stone-400 hover:text-stone-600 dark:hover:text-stone-200 transition-colors">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <ul className="py-2 max-h-72 overflow-y-auto">
              {getCompatibleVersions(bookId).filter(v => v.id !== version).map(v => (
                <li key={v.id}>
                  <button onClick={() => handleSelectCompareVersion(v.id)}
                    className={`w-full text-left px-5 py-3 transition-colors hover:bg-stone-100 dark:hover:bg-stone-800 ${compareVersion === v.id ? 'bg-stone-200 dark:bg-stone-700 font-semibold' : ''}`}>
                    <p className="text-sm font-medium text-stone-800 dark:text-stone-100">{v.name}</p>
                    <p className="text-xs text-stone-400 dark:text-stone-500 mt-0.5">{v.id}</p>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

    </div>
  )
}