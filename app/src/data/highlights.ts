// Grifos de trechos: posições de caracteres dentro do texto de um versículo

export interface Piece {
  verse: number
  start: number
  end: number
}

// as posições dependem do texto, por isso o grifo pertence a uma versão
export interface Highlight extends Piece {
  version: string
  bookId: string
  chapter: number
  color: string
}

export interface Point {
  verse: number
  offset: number
}

const WORD_CHAR = /[\p{L}\p{M}\p{N}’'-]/u

export function overlaps(a: Piece, b: Piece): boolean {
  return a.verse === b.verse && a.start < b.end && b.start < a.end
}

// Remove os trechos indicados, preservando o que sobra de cada grifo
export function subtractPieces(highlights: Highlight[], version: string, bookId: string, chapter: number, pieces: Piece[]): Highlight[] {
  return pieces.reduce((list, piece) => list.flatMap(h => {
    if (h.version !== version || h.bookId !== bookId || h.chapter !== chapter || !overlaps(h, piece)) return [h]
    const rest: Highlight[] = []
    if (h.start < piece.start) rest.push({ ...h, end: piece.start })
    if (h.end > piece.end) rest.push({ ...h, start: piece.end })
    return rest
  }), highlights)
}

// Trecho entre dois pontos do texto, completando as palavras nas pontas
export function piecesBetween(a: Point, b: Point, texts: Record<string, string>): Piece[] {
  const [first, last] = a.verse < b.verse || (a.verse === b.verse && a.offset <= b.offset) ? [a, b] : [b, a]
  const pieces: Piece[] = []
  for (let verse = first.verse; verse <= last.verse; verse++) {
    const text = texts[String(verse)]
    if (text === undefined) continue
    let start = verse === first.verse ? first.offset : 0
    let end = verse === last.verse ? last.offset : text.length
    while (start > 0 && WORD_CHAR.test(text[start - 1]) && WORD_CHAR.test(text[start] ?? '')) start--
    // um toque no fim da palavra também a inclui
    if (first.verse === last.verse && start === end) while (start > 0 && WORD_CHAR.test(text[start - 1])) start--
    while (end > 0 && end < text.length && WORD_CHAR.test(text[end]) && WORD_CHAR.test(text[end - 1])) end++
    while (start < end && /\s/.test(text[start])) start++
    while (end > start && /\s/.test(text[end - 1])) end--
    if (start < end) pieces.push({ verse, start, end })
  }
  return pieces
}

// A palavra que está na posição indicada
export function wordAt(text: string, { verse, offset }: Point): Piece | null {
  let start = WORD_CHAR.test(text[offset] ?? '') ? offset : offset - 1
  if (!WORD_CHAR.test(text[start] ?? '')) return null
  let end = start + 1
  while (start > 0 && WORD_CHAR.test(text[start - 1])) start--
  while (end < text.length && WORD_CHAR.test(text[end])) end++
  return { verse, start, end }
}

// A borracha leva junto espaços e pontuação vizinhos, para não sobrarem pontinhos pintados
export function widenForErase(piece: Piece, text: string): Piece {
  let { start, end } = piece
  while (start > 0 && !WORD_CHAR.test(text[start - 1])) start--
  while (end < text.length && !WORD_CHAR.test(text[end])) end++
  return { ...piece, start, end }
}

export interface Segment {
  text: string
  color?: string
  selected: boolean
}

// Divide o versículo em partes com a mesma aparência
export function segmentsOf(text: string, marks: (Piece & { color: string })[], selection?: Piece): Segment[] {
  const cuts = new Set([0, text.length])
  for (const piece of selection ? [...marks, selection] : marks) {
    cuts.add(Math.min(piece.start, text.length))
    cuts.add(Math.min(piece.end, text.length))
  }
  const points = Array.from(cuts).sort((a, b) => a - b)
  return points.slice(1).map((end, i) => {
    const start = points[i]
    return {
      text: text.slice(start, end),
      color: marks.find(m => m.start <= start && m.end >= end)?.color,
      selected: !!selection && selection.start <= start && selection.end >= end,
    }
  })
}
