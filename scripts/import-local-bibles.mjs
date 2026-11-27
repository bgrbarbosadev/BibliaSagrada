/**
 * Importa Bíblias locais (pt_<versão>.json) para app/public/data
 *
 * Uso:
 *   node scripts/import-local-bibles.mjs <pasta-com-os-json>
 */

import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const OUTPUT_DIR = join(ROOT, 'app', 'public', 'data')

// Os arquivos de origem têm os 66 livros na mesma ordem do índice do app
const BOOKS = [...readFileSync(join(ROOT, 'app', 'src', 'data', 'booksIndex.ts'), 'utf-8')
  .matchAll(/id: '(\w+)'.*chapters: (\d+)/g)]
  .map(([, id, chapters]) => ({ id, chapters: Number(chapters) }))

const sourceDir = process.argv[2]
if (!sourceDir) {
  console.error('Uso: node scripts/import-local-bibles.mjs <pasta-com-os-json>')
  process.exit(1)
}

for (const file of readdirSync(sourceDir)) {
  const match = file.match(/^pt_(\w+)\.json$/i)
  if (!match) continue
  const version = match[1].toUpperCase()

  const books = JSON.parse(readFileSync(join(sourceDir, file), 'utf-8').replace(/^﻿/, ''))
  if (books.length !== BOOKS.length || books.some((b, i) => b.chapters.length !== BOOKS[i].chapters)) {
    throw new Error(`${file}: livros ou capítulos não conferem com o índice do app`)
  }

  const dir = join(OUTPUT_DIR, version)
  mkdirSync(dir, { recursive: true })
  books.forEach((book, i) => {
    const chapters = Object.fromEntries(book.chapters.map((verses, c) =>
      [c + 1, Object.fromEntries(verses.map((text, v) => [v + 1, text.trim()]))]))
    const data = { version, book: BOOKS[i].id, chapters }
    writeFileSync(join(dir, `${BOOKS[i].id}.json`), JSON.stringify(data), 'utf-8')
  })
  console.log(`✓ ${version}: ${books.length} livros`)
}
