// usada também pelos marcadores salvos antes de haver escolha de cor
export const DEFAULT_MARK_COLOR = '#fef08a'

export const MARK_COLORS = [
  { value: DEFAULT_MARK_COLOR, label: 'Amarelo' },
  { value: '#bbf7d0', label: 'Verde claro' },
  { value: '#bae6fd', label: 'Azul claro' },
  { value: '#fbcfe8', label: 'Rosa' },
  { value: '#1e3a8a', label: 'Azul escuro' },
  { value: '#14532d', label: 'Verde escuro' },
  { value: '#7f1d1d', label: 'Vinho' },
  { value: '#581c87', label: 'Roxo' },
]

// letra branca em cor escura e escura em cor clara (luminância relativa da WCAG)
export function textColorFor(background: string): string {
  const [r, g, b] = [1, 3, 5].map(i => {
    const c = parseInt(background.slice(i, i + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b
  return luminance > 0.179 ? '#1c1917' : '#ffffff'
}
