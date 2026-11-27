import { useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate, useParams } from 'react-router-dom'
import NoteModal from './NoteModal'
import ShareModal from './ShareModal'
import { VERSIONS } from '../data/versions'
import type { BgTheme } from './Sidebar'
import { useBibleData } from '../hooks/useBibleData'
import { useReaderStore, type Note } from '../store/useReaderStore'
import { noteReference } from '../data/noteReference'

interface Props {
  theme: BgTheme
  labelClass: string
  onOpen: () => void
}

export default function NotesList({ theme, labelClass, onOpen }: Props) {
  const isDark = theme.isDark
  const [editing, setEditing] = useState<Note | null>(null)
  const [sharing, setSharing] = useState<Note | null>(null)
  const { data } = useBibleData(editing?.version ?? '', editing?.bookId ?? '')
  const updateNote = useReaderStore(s => s.updateNote)
  const allNotes = useReaderStore(s => s.notes)
  const { book, chapter } = useParams()
  // só as notas do capítulo aberto (em qualquer versão)
  const notes = allNotes.filter(n => n.bookId === book && n.chapter === Number(chapter))
  const removeNote = useReaderStore(s => s.removeNote)
  const navigate = useNavigate()
  const card = isDark ? 'border-white/10 bg-white/5 text-white/90' : 'border-stone-300/70 bg-white/50 text-stone-800 dark:text-stone-200'

  function open(note: Note) {
    navigate(`/ler/${note.version}/${note.bookId}/${note.chapter}?verse=${note.verses[0]}`)
    onOpen()
  }

  return (
    <section>
      <h2 className={`text-xs font-semibold uppercase tracking-wider mb-3 ${labelClass}`}>
        Notas do capítulo{notes.length > 0 && ` (${notes.length})`}
      </h2>
      {notes.length === 0 ? (
        <p className={`text-xs ${labelClass}`}>Nenhuma nota neste capítulo. Dê duplo clique num versículo, ou arraste sobre um trecho, e toque em “Criar nota”.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {notes.map(note => {
            const reference = noteReference(note.bookId, note.chapter, note.verses)
            return (
              <li key={note.id} className={`flex items-start gap-1 rounded-lg border ${card}`}>
                <button onClick={() => open(note)} title="Abrir passagem" className="flex-1 min-w-0 text-left px-3 py-2">
                  <p className="text-sm font-semibold">
                    {reference} <span className={`text-xs font-normal ${labelClass}`}>{note.version}</span>
                  </p>
                  {note.excerpt && <p className={`text-xs italic break-words mt-1 ${labelClass}`}>“{note.excerpt}”</p>}
                  <p className="text-sm whitespace-pre-wrap break-words mt-1">{note.text}</p>
                  <p className={`text-[11px] mt-1 ${labelClass}`}>{new Date(note.createdAt).toLocaleDateString('pt-BR')}</p>
                </button>
                <button
                  onClick={() => setSharing(note)}
                  title="Compartilhar nota"
                  aria-label={`Compartilhar nota de ${reference}`}
                  className={`py-2 px-1 text-base leading-none hover:text-amber-500 ${labelClass}`}
                >
                  ↗&#xFE0E;
                </button>
                <button
                  onClick={() => setEditing(note)}
                  title="Editar nota"
                  aria-label={`Editar nota de ${reference}`}
                  className={`py-2 px-1 text-base leading-none hover:text-amber-500 ${labelClass}`}
                >
                  ✎
                </button>
                <button
                  onClick={() => { if (window.confirm(`Excluir a nota de ${reference}?`)) removeNote(note.id) }}
                  title="Excluir nota"
                  aria-label={`Excluir nota de ${reference}`}
                  className={`p-2 text-lg leading-none hover:text-red-500 ${labelClass}`}
                >
                  ×
                </button>
              </li>
            )
          })}
        </ul>
      )}

      {sharing && createPortal(
        <ShareModal
          content={{
            title: 'Minha nota',
            body: sharing.text,
            reference: noteReference(sharing.bookId, sharing.chapter, sharing.verses),
            version: `${sharing.version} — ${VERSIONS.find(v => v.id === sharing.version)?.name ?? ''}`,
          }}
          theme={theme}
          onClose={() => setSharing(null)}
        />,
        document.body,
      )}

      {/* fora da barra lateral, cuja transformação prenderia a janela dentro dela */}
      {editing && createPortal(
        <NoteModal
          reference={noteReference(editing.bookId, editing.chapter, editing.verses)}
          passage={editing.excerpt ? `“${editing.excerpt}”` : editing.verses.map(v => `${v} ${data?.chapters[String(editing.chapter)]?.[String(v)] ?? ''}`).join(' ')}
          theme={theme}
          initialText={editing.text}
          onClose={() => setEditing(null)}
          onSave={text => { updateNote(editing.id, text); setEditing(null) }}
        />,
        document.body,
      )}
    </section>
  )
}
