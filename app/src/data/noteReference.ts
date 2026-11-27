import { getBook } from './booksIndex'

// Ex.: "Gênesis 1:1-3, 5"
export function noteReference(bookId: string, chapter: number, verses: number[]): string {
  const ranges: [number, number][] = []
  for (const v of [...verses].sort((a, b) => a - b)) {
    const last = ranges[ranges.length - 1]
    if (last && v === last[1] + 1) last[1] = v
    else ranges.push([v, v])
  }
  const list = ranges.map(([from, to]) => (from === to ? `${from}` : `${from}-${to}`)).join(', ')
  return `${getBook(bookId)?.name ?? bookId} ${chapter}:${list}`
}
