import { useReaderStore } from '../store/useReaderStore'
import { MARK_COLORS, textColorFor } from '../data/markColors'
import type { BgTheme } from './Sidebar'

interface Props {
  theme: BgTheme
  onClose: () => void
}

// Define uma vez a cor usada nas marcações
export default function HighlighterModal({ theme, onClose }: Props) {
  const { penColor, setPenColor } = useReaderStore()
  const text = theme.isDark ? 'text-white' : 'text-stone-800'
  const ring = (active: boolean) => (active ? 'ring-2 ring-offset-2 ring-amber-500' : '')
  const swatch = 'h-10 rounded-lg border border-stone-400/40 font-serif text-sm'

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <div
        role="dialog"
        aria-label="Marca-texto"
        onClick={e => e.stopPropagation()}
        className={`w-full sm:max-w-sm max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl shadow-2xl p-5 flex flex-col gap-4 ${theme.isDark ? 'bg-stone-900' : 'bg-white'} ${text}`}
      >
        <div className="flex items-center justify-between">
          <h3 className="text-base font-semibold">Marca-texto</h3>
          <button onClick={onClose} aria-label="Fechar" className="px-2 text-xl leading-none opacity-60">×</button>
        </div>

        <section role="group" aria-label="Cor da marcação" className="flex flex-col gap-2">
          <p className="text-xs font-semibold uppercase tracking-wider opacity-70">Cor de fundo da marcação</p>
          <div className="grid grid-cols-4 gap-2">
            {MARK_COLORS.map(color => (
              <button
                key={color.value}
                onClick={() => setPenColor(color.value)}
                title={color.label}
                aria-label={color.label}
                aria-pressed={penColor === color.value}
                style={{ backgroundColor: color.value, color: textColorFor(color.value) }}
                className={`${swatch} ${ring(penColor === color.value)}`}
              >
                Aa
              </button>
            ))}
          </div>
          <label className="flex items-center gap-2 text-xs cursor-pointer">
            <input type="color" value={penColor} onChange={e => setPenColor(e.target.value)} className="w-10 h-8 bg-transparent cursor-pointer" />
            Outra cor de marcação
          </label>
        </section>

        <p className="font-serif text-sm leading-relaxed">
          Exemplo: o Senhor é o meu{' '}
          <mark style={{ backgroundColor: penColor, color: textColorFor(penColor) }}>pastor</mark>.
        </p>

        <button onClick={onClose} className="py-2 rounded-lg bg-amber-500 text-white text-sm font-semibold">Concluir</button>
      </div>
    </div>
  )
}
