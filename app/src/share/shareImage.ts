import type { BgThemeId } from '../store/useReaderStore'

export interface ShareContent {
  title?: string      // ex.: "Minha nota"
  body: string        // parágrafos separados por \n
  reference: string   // ex.: "Salmos 23:1-3"
  version: string     // ex.: "ARC — Almeida Revista e Corrigida"
  rtl?: boolean
}

// mesmas cores dos temas de fundo da leitura
function palette(themeId: BgThemeId, dark: boolean) {
  switch (themeId) {
    case 'parchment': return { stops: ['#f9f0d8', '#eedcaa'], text: '#000000', accent: '#92400e' }
    case 'forest':    return { stops: ['#162216', '#1f3a1f', '#2d4a2d'], text: '#ffffff', accent: '#fbbf24' }
    case 'night':     return { stops: ['#0f0c29', '#302b63', '#1a1830'], text: '#eef2ff', accent: '#fbbf24' }
    case 'black':     return { stops: ['#000000', '#000000'], text: '#e5e5e5', accent: '#fbbf24' }
    default:
      return dark
        ? { stops: ['#1c1917', '#1c1917'], text: '#f5f5f4', accent: '#fbbf24' }
        : { stops: ['#fafaf9', '#fafaf9'], text: '#292524', accent: '#b45309' }
  }
}

const WIDTH = 1080
const MARGIN = 90

function wrap(ctx: CanvasRenderingContext2D, paragraph: string, maxWidth: number): string[] {
  const lines: string[] = []
  let line = ''
  for (let word of paragraph.split(/\s+/).filter(Boolean)) {
    const candidate = line ? `${line} ${word}` : word
    if (ctx.measureText(candidate).width <= maxWidth) { line = candidate; continue }
    if (line) lines.push(line)
    // palavra maior que a linha (ex.: um link numa nota) é quebrada
    while (ctx.measureText(word).width > maxWidth && word.length > 1) {
      let cut = word.length - 1
      while (cut > 1 && ctx.measureText(word.slice(0, cut)).width > maxWidth) cut--
      lines.push(word.slice(0, cut))
      word = word.slice(cut)
    }
    line = word
  }
  lines.push(line)
  return lines
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise(resolve => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => resolve(null)
    image.src = src
  })
}

export async function renderShareImage(content: ShareContent, themeId: BgThemeId, dark: boolean): Promise<Blob> {
  const colors = palette(themeId, dark)
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')!
  const maxWidth = WIDTH - MARGIN * 2

  // textos longos usam letra menor
  const size = content.body.length > 900 ? 32 : content.body.length > 350 ? 40 : 52
  const lineHeight = Math.round(size * 1.5)
  const bodyFont = `${size}px Georgia, serif`
  ctx.font = bodyFont
  const lines = content.body.split('\n').flatMap(p => wrap(ctx, p, maxWidth))

  ctx.font = '30px sans-serif'
  const versionLines = wrap(ctx, content.version, maxWidth)

  const titleHeight = content.title ? 90 : 0
  const footerHeight = 150 + versionLines.length * 42
  const contentHeight = titleHeight + lines.length * lineHeight + footerHeight
  // limite do canvas; só é atingido por seleções enormes
  const height = Math.min(Math.max(WIDTH, contentHeight + MARGIN * 2), 16000)
  canvas.width = WIDTH
  canvas.height = height

  const gradient = ctx.createLinearGradient(0, 0, WIDTH * 0.35, height)
  colors.stops.forEach((color, i) => gradient.addColorStop(i / (colors.stops.length - 1), color))
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, WIDTH, height)

  // a mesma imagem exibida atrás do texto na leitura
  const image = await loadImage('/img/cristo.png')
  if (image) {
    const scale = Math.max(WIDTH / image.width, height / image.height)
    const w = image.width * scale
    const h = image.height * scale
    ctx.globalAlpha = 0.25
    ctx.drawImage(image, (WIDTH - w) / 2, (height - h) / 2, w, h)
    ctx.globalAlpha = 1
  }

  let y = Math.max(MARGIN, (height - contentHeight) / 2)
  ctx.textBaseline = 'top'
  ctx.textAlign = 'left'

  if (content.title) {
    ctx.fillStyle = colors.accent
    ctx.font = 'bold 36px sans-serif'
    ctx.fillText(content.title, MARGIN, y)
    y += titleHeight
  }

  ctx.fillStyle = colors.text
  ctx.font = bodyFont
  if (content.rtl) { ctx.direction = 'rtl'; ctx.textAlign = 'right' }
  for (const line of lines) {
    ctx.fillText(line, content.rtl ? WIDTH - MARGIN : MARGIN, y)
    y += lineHeight
  }
  ctx.direction = 'ltr'
  ctx.textAlign = 'left'

  y += 40
  ctx.fillStyle = colors.accent
  ctx.fillRect(MARGIN, y, 120, 5)
  y += 35
  ctx.font = 'bold 44px Georgia, serif'
  ctx.fillText(content.reference, MARGIN, y)
  y += 70
  ctx.fillStyle = colors.text
  ctx.font = '30px sans-serif'
  for (const line of versionLines) {
    ctx.fillText(line, MARGIN, y)
    y += 42
  }

  return new Promise((resolve, reject) =>
    canvas.toBlob(blob => (blob ? resolve(blob) : reject(new Error('Falha ao gerar a imagem'))), 'image/png'))
}

export function shareText(content: ShareContent): string {
  return [content.title, content.body, `${content.reference} — ${content.version}`].filter(Boolean).join('\n\n')
}
