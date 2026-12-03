import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { DEFAULT_MARK_COLOR } from '../data/markColors'
import { subtractPieces, type Highlight, type Piece } from '../data/highlights'
import type { VoiceGender } from '../native/voiceGender'

type Theme = 'light' | 'dark'

export const MIN_FONT_SIZE = 12
export const MAX_FONT_SIZE = 40
const FONT_STEP = 2

export type BgThemeId = 'default' | 'parchment' | 'forest' | 'night' | 'black'
export type ReadingPlanId = 'free' | 'gospels' | 'psalms' | 'new-testament' | 'full-bible'
export type MusicTrackId = 'fundo1' | 'fundo2' | 'fundo3' | 'fundo4'

export interface Note {
  id: string
  version: string
  bookId: string
  chapter: number
  verses: number[]
  excerpt?: string // trecho grifado a que a nota se refere
  text: string
  createdAt: number
}

export interface Location {
  version: string
  bookId: string
  chapter: number
}

interface ReaderStore {
  lastLocation: Location | null // onde a leitura parou, para reabrir ali
  setLastLocation: (location: Location) => void
  theme: Theme
  isCompareMode: boolean
  compareVersions: string[]
  fontSize: number
  voiceGender: VoiceGender
  bgTheme: BgThemeId
  readingPlan: ReadingPlanId
  musicTrack: MusicTrackId | null
  musicVolume: number
  readPages: string[]
  markedVerses: string[]
  markColors: Record<string, string>
  highlights: Highlight[]
  penColor: string // fundo aplicado ao marcar
  setPenColor: (color: string) => void
  // color null apaga os grifos do trecho
  applyHighlight: (version: string, bookId: string, chapter: number, pieces: Piece[], color: string | null) => void
  notes: Note[]
  addNote: (note: Omit<Note, 'id' | 'createdAt'>) => void
  updateNote: (id: string, text: string) => void
  removeNote: (id: string) => void
  toggleTheme: () => void
  toggleCompareMode: () => void
  setCompareVersions: (versions: string[]) => void
  increaseFontSize: () => void
  decreaseFontSize: () => void
  setBgTheme: (id: BgThemeId) => void
  setVoiceGender: (gender: VoiceGender) => void
  setReadingPlan: (id: ReadingPlanId) => void
  setMusicTrack: (id: MusicTrackId | null) => void
  setMusicVolume: (v: number) => void
  toggleReadPage: (bookId: string, chapter: number) => void
  // color null remove a marcação
  setMarkedVerses: (bookId: string, chapter: number, verses: number[], color: string | null) => void
}

function applyTheme(theme: Theme) {
  const root = document.documentElement
  if (theme === 'dark') {
    root.classList.add('dark')
  } else {
    root.classList.remove('dark')
  }
}

const SCROLLBAR_VARS: Record<BgThemeId, { track: string; thumb: string }> = {
  default:   { track: '#f5f5f4', thumb: '#d6d3d1' },
  parchment: { track: '#f5e6c8', thumb: '#c8a870' },
  forest:    { track: '#162216', thumb: '#2d5a2d' },
  night:     { track: '#0f0c29', thumb: '#4c4880' },
  black:     { track: '#000000', thumb: '#404040' },
}

function applyBgTheme(id: BgThemeId) {
  const root = document.documentElement
  const vars = SCROLLBAR_VARS[id]
  root.style.setProperty('--scrollbar-track', vars.track)
  root.style.setProperty('--scrollbar-thumb', vars.thumb)
}

export const useReaderStore = create<ReaderStore>()(
  persist(
    (set) => ({
      theme: 'light',
      isCompareMode: false,
      compareVersions: [],
      fontSize: 18,
      voiceGender: 'female',
      bgTheme: 'default',
      readingPlan: 'free',
      musicTrack: null,
      musicVolume: 0.3,

      readPages: [],
      markedVerses: [],
      lastLocation: null,
      setLastLocation: (lastLocation) => set({ lastLocation }),
      markColors: {},
      highlights: [],
      penColor: DEFAULT_MARK_COLOR,
      setPenColor: (penColor) => set({ penColor }),

      applyHighlight: (version, bookId, chapter, pieces, color) =>
        set((state) => {
          const rest = subtractPieces(state.highlights, version, bookId, chapter, pieces)
          if (!color) return { highlights: rest }
          const added = pieces.map(p => ({ ...p, version, bookId, chapter, color }))
          return { highlights: [...rest, ...added] }
        }),
      notes: [],

      // mais recentes primeiro
      addNote: (note) =>
        set((state) => {
          const createdAt = Date.now()
          const id = `${createdAt}-${Math.random().toString(36).slice(2, 8)}`
          return { notes: [{ ...note, id, createdAt }, ...state.notes] }
        }),

      updateNote: (id, text) =>
        set((state) => ({ notes: state.notes.map(n => (n.id === id ? { ...n, text } : n)) })),

      removeNote: (id) =>
        set((state) => ({ notes: state.notes.filter(n => n.id !== id) })),

      setVoiceGender: (gender) => set({ voiceGender: gender }),
      setMusicTrack: (id) => set({ musicTrack: id }),
      setMusicVolume: (v) => set({ musicVolume: v }),

      toggleReadPage: (bookId, chapter) =>
        set((state) => {
          const key = `${bookId}/${chapter}`
          const exists = state.readPages.includes(key)
          return {
            readPages: exists
              ? state.readPages.filter(p => p !== key)
              : [...state.readPages, key],
          }
        }),

      setMarkedVerses: (bookId, chapter, verses, color) =>
        set((state) => {
          const keys = verses.map(v => `${bookId}/${chapter}/${v}`)
          const others = state.markedVerses.filter(k => !keys.includes(k))
          const markColors = { ...state.markColors }
          for (const key of keys) {
            if (color) markColors[key] = color
            else delete markColors[key]
          }
          return { markedVerses: color ? [...others, ...keys] : others, markColors }
        }),

      toggleTheme: () =>
        set((state) => {
          const next: Theme = state.theme === 'light' ? 'dark' : 'light'
          applyTheme(next)
          return { theme: next }
        }),

      toggleCompareMode: () =>
        set((state) => ({ isCompareMode: !state.isCompareMode })),

      setCompareVersions: (versions) =>
        set({ compareVersions: versions }),

      increaseFontSize: () =>
        set((state) => ({ fontSize: Math.min(state.fontSize + FONT_STEP, MAX_FONT_SIZE) })),

      decreaseFontSize: () =>
        set((state) => ({ fontSize: Math.max(state.fontSize - FONT_STEP, MIN_FONT_SIZE) })),

      setBgTheme: (id) => { applyBgTheme(id); set({ bgTheme: id }) },

      setReadingPlan: (id) => set({ readingPlan: id }),
    }),
    {
      name: 'biblia-reader-settings',
      onRehydrateStorage: () => (state) => {
        if (state) {
          applyTheme(state.theme)
          applyBgTheme(state.bgTheme)
        }
      },
    }
  )
)