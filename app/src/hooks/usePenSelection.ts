import { useEffect, useRef, useState } from 'react'
import { piecesBetween, type Piece, type Point } from '../data/highlights'

// posição (versículo e caractere) sob o ponteiro
export function locate(x: number, y: number, container: HTMLElement): Point | null {
  const verseEl = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-verse]')
  const textEl = verseEl?.querySelector<HTMLElement>('[data-text]')
  if (!verseEl || !textEl || !container.contains(verseEl)) return null

  const doc = document as unknown as {
    caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null
    caretRangeFromPoint?: (x: number, y: number) => Range | null
  }
  const caret = doc.caretPositionFromPoint?.(x, y)
  const fallback = caret ? null : doc.caretRangeFromPoint?.(x, y)
  const node = caret?.offsetNode ?? fallback?.startContainer
  const nodeOffset = caret?.offset ?? fallback?.startOffset ?? 0
  const verse = Number(verseEl.dataset.verse)

  if (node && textEl.contains(node)) {
    const range = document.createRange()
    range.setStart(textEl, 0)
    range.setEnd(node, nodeOffset)
    return { verse, offset: range.toString().length }
  }
  // sobre o número ou a margem: início ou fim do versículo
  const box = textEl.getClientRects()[0]
  const before = box && (y < box.top || (x < box.left && y < box.bottom))
  return { verse, offset: before ? 0 : textEl.textContent?.length ?? 0 }
}

interface Drag {
  pointerId: number
  pen: boolean
  x: number
  y: number
  anchor: Point
  pieces: Piece[]
  active: boolean
}

// Grifar arrastando com o mouse ou com a caneta. O dedo só pinta com touchPaints
// (ferramenta Caneta ou Borracha ligada); fora disso continua rolando a página.
export function usePenSelection(texts: Record<string, string>, onSelect?: (pieces: Piece[]) => void, touchPaints = false) {
  const containerRef = useRef<HTMLDivElement>(null)
  const drag = useRef<Drag | null>(null)
  const [preview, setPreview] = useState<Piece[] | null>(null)

  // sem isto o tablet rola a página enquanto a caneta arrasta
  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const block = (e: TouchEvent) => { if (drag.current?.pen) e.preventDefault() }
    el.addEventListener('touchmove', block, { passive: false })
    return () => el.removeEventListener('touchmove', block)
  }, [])

  function finish() {
    drag.current = null
    setPreview(null)
  }

  const handlers = {
    onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
      if (!onSelect || (e.pointerType === 'touch' && !touchPaints) || e.button !== 0) return
      const anchor = locate(e.clientX, e.clientY, e.currentTarget)
      if (!anchor) return
      drag.current = { pointerId: e.pointerId, pen: e.pointerType === 'pen', x: e.clientX, y: e.clientY, anchor, pieces: [], active: false }
    },
    onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
      const current = drag.current
      if (!current || current.pointerId !== e.pointerId) return
      // botão solto fora da área antes de começar a arrastar
      if (!current.active && e.buttons === 0) return finish()
      // pequenos tremores continuam sendo um clique
      if (!current.active && Math.hypot(e.clientX - current.x, e.clientY - current.y) < (current.pen || e.pointerType === 'touch' ? 10 : 5)) return
      if (!current.active) {
        current.active = true
        e.currentTarget.setPointerCapture(e.pointerId)
      }
      const focus = locate(e.clientX, e.clientY, e.currentTarget)
      if (!focus) return
      current.pieces = piecesBetween(current.anchor, focus, texts)
      setPreview(current.pieces)
    },
    onPointerUp() {
      const current = drag.current
      if (current?.active) {
        if (current.pieces.length) onSelect?.(current.pieces)
      }
      finish()
    },
    onPointerCancel: finish,
  }

  return { containerRef, handlers, preview }
}
