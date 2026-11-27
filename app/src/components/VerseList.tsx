import { memo } from 'react'
import VerseItem from './VerseItem'
import { DEFAULT_MARK_COLOR } from '../data/markColors'
import { useReaderStore } from '../store/useReaderStore'
import type { ChapterData } from '../types/bible'
import { wordAt, type Piece } from '../data/highlights'
import { locate, usePenSelection } from '../hooks/usePenSelection'

interface Props {
  chapter: ChapterData
  highlightVerse: number | null
  speakingVerse: number | null
  rtl: boolean
  bodyClass?: string
  bookId: string
  chapterNum: number
  version?: string
  textSelection?: Piece[]
  onTextSelection?: (pieces: Piece[]) => void
  eraser?: boolean
  paintColor?: string // ferramenta Caneta ligada: cor aplicada ao deslizar
  onErase?: (pieces: Piece[]) => void
  selectedVerses?: number[]
  onSelectionChange?: (verses: number[]) => void
}

const VerseList = memo(function VerseList({ chapter, highlightVerse, speakingVerse, rtl, bodyClass, bookId, chapterNum, selectedVerses = [], onSelectionChange, version, textSelection = [], onTextSelection, eraser = false, onErase, paintColor }: Props) {
  const fontSize = useReaderStore((s) => s.fontSize)
  const markedVerses = useReaderStore((s) => s.markedVerses)
  const markColors = useReaderStore((s) => s.markColors)
  const highlights = useReaderStore((s) => s.highlights)
  const { containerRef, handlers, preview } = usePenSelection(chapter, eraser ? onErase : onTextSelection, eraser || !!paintColor)
  const painted = preview ?? textSelection
  const entries = Object.entries(chapter).sort(
    ([a], [b]) => Number(a) - Number(b)
  )

  // só o duplo clique seleciona (ou solta) o versículo inteiro; arrastar grifa um trecho
  function handleDoubleClick(e: React.MouseEvent<HTMLDivElement>) {
    if (!onSelectionChange || eraser || paintColor) return
    const el = (e.target as HTMLElement).closest<HTMLElement>('[data-verse]')
    if (!el) return
    const verse = Number(el.dataset.verse)
    window.getSelection()?.removeAllRanges()
    onSelectionChange(selectedVerses.includes(verse)
      ? selectedVerses.filter(v => v !== verse)
      : [...selectedVerses, verse])
  }

  // um toque apaga (borracha) ou pinta (caneta) só a palavra tocada
  function handleClick(e: React.MouseEvent<HTMLDivElement>) {
    if (!eraser && !paintColor) return
    const point = locate(e.clientX, e.clientY, e.currentTarget)
    const word = point && wordAt(chapter[String(point.verse)] ?? '', point)
    if (word) (eraser ? onErase : onTextSelection)?.([word])
  }

  return (
    <div
      ref={containerRef}
      className={`relative flex flex-col gap-0.5 ${onTextSelection ? `select-none [-webkit-touch-callout:none] ${eraser || paintColor ? 'touch-pan-y' : 'touch-manipulation'} ${eraser ? 'eraser-cursor' : 'pen-cursor'}` : ''}`}
      onClick={handleClick}
      onDoubleClick={handleDoubleClick}
      // o toque longo do Android abriria um menu e interromperia o traço
      onContextMenu={e => { if (eraser || paintColor) e.preventDefault() }}
      {...handlers}
    >
      {entries.map(([num, text]) => (
        <VerseItem
          key={num}
          number={num}
          text={text}
          highlighted={highlightVerse === Number(num)}
          speaking={speakingVerse === Number(num)}
          markColor={markedVerses.includes(`${bookId}/${chapterNum}/${num}`)
            ? markColors[`${bookId}/${chapterNum}/${num}`] ?? DEFAULT_MARK_COLOR
            : undefined}
          selected={selectedVerses.includes(Number(num))}
          marks={highlights.filter(h => h.version === version && h.bookId === bookId && h.chapter === chapterNum && h.verse === Number(num))}
          penSelection={painted.find(p => p.verse === Number(num))}
          previewColor={paintColor}
          rtl={rtl}
          fontSize={fontSize}
          bodyClass={bodyClass}
        />
      ))}
    </div>
  )
})

export default VerseList