import { useState } from 'react'
import type { BgTheme } from './Sidebar'

interface Props {
  reference: string
  passage: string
  theme: BgTheme
  initialText?: string
  onSave: (text: string) => void
  onClose: () => void
}

export default function NoteModal({ reference, passage, theme, initialText = '', onSave, onClose }: Props) {
  const [text, setText] = useState(initialText)
  const field = theme.isDark ? 'bg-white/5 border-white/15 text-white' : 'bg-white border-stone-300 text-stone-800'
  const muted = theme.isDark ? 'text-white/60' : 'text-stone-500'

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm">
      <form
        onSubmit={e => { e.preventDefault(); if (text.trim()) onSave(text.trim()) }}
        className={`w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl shadow-2xl p-5 flex flex-col gap-3 ${theme.isDark ? 'bg-stone-900' : 'bg-white'}`}
      >
        <h2 className={`text-base font-semibold ${theme.isDark ? 'text-white' : 'text-stone-800'}`}>Nota — {reference}</h2>
        <p className={`max-h-28 overflow-y-auto text-sm font-serif italic border-l-2 border-amber-500 ps-3 ${muted}`}>{passage}</p>
        <textarea
          autoFocus
          rows={5}
          value={text}
          onChange={e => setText(e.target.value)}
          placeholder="Escreva sua nota sobre a passagem…"
          aria-label="Texto da nota"
          className={`w-full rounded-lg border p-3 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 ${field}`}
        />
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className={`px-4 py-2 text-sm rounded-lg hover:opacity-70 ${muted}`}>
            Cancelar
          </button>
          <button type="submit" disabled={!text.trim()} className="px-4 py-2 text-sm font-semibold rounded-lg bg-amber-500 text-white disabled:opacity-40">
            {initialText ? 'Salvar alterações' : 'Salvar nota'}
          </button>
        </div>
      </form>
    </div>
  )
}
