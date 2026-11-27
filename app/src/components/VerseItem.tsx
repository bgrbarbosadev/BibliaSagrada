import { memo, useEffect, useRef } from 'react'
import { textColorFor } from '../data/markColors'
import { segmentsOf, type Piece } from '../data/highlights'

interface Props {
  number: string
  text: string
  highlighted: boolean
  speaking: boolean
  markColor?: string
  selected: boolean
  marks: (Piece & { color: string })[]
  penSelection?: Piece
  previewColor?: string
  rtl: boolean
  fontSize: number
  bodyClass?: string
}

const VerseItem = memo(function VerseItem({ number, text, highlighted, speaking, markColor, selected, marks, penSelection, previewColor, rtl, fontSize, bodyClass }: Props) {
  const ref = useRef<HTMLParagraphElement>(null)
  // seleção, leitura e destaque têm prioridade sobre a cor da marcação
  const colored = markColor && !selected && !highlighted && !speaking
  const textColor = colored ? textColorFor(markColor) : undefined

  useEffect(() => {
    if (highlighted && ref.current) {
      ref.current.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
  }, [highlighted])

  useEffect(() => {
    if (speaking && ref.current) {
      ref.current.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
  }, [speaking])

  return (
    <p
      ref={ref}
      data-verse={number}
      aria-selected={selected}
      dir={rtl ? 'rtl' : 'ltr'}
      style={{ fontSize, backgroundColor: colored ? markColor : undefined, color: textColor }}
      className={`py-1.5 px-2 rounded transition-colors leading-relaxed font-serif cursor-pointer ${
        bodyClass ?? 'text-stone-800 dark:text-stone-100'
      } ${
        selected
          ? 'bg-sky-500/20 border-l-2 border-sky-600'
          : highlighted
          ? 'verse-highlight'
          : speaking
            ? 'bg-amber-500/25 border-l-2 border-amber-500'
            : markColor
              ? ''
              : 'hover:bg-black/5 dark:hover:bg-white/5'
      }`}
    >
      <sup style={{ color: textColor }} className="text-amber-500 font-sans text-xs font-bold select-none me-2">
        {number}
      </sup>
      <span data-text>
        {segmentsOf(text, marks, penSelection).map((part, i) =>
          part.selected || part.color ? (
            <mark
              key={i}
              data-selection={part.selected || undefined}
              style={part.selected
                ? previewColor
                  ? { backgroundColor: previewColor, color: textColorFor(previewColor) }
                  : { backgroundColor: 'rgba(14, 165, 233, 0.4)', color: 'inherit' }
                : { backgroundColor: part.color, color: textColorFor(part.color!) }}
            >
              {part.text}
            </mark>
          ) : part.text)}
      </span>
    </p>
  )
})

export default VerseItem