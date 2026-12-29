import { PDFDocument, rgb, type PDFFont, type PDFPage, type RGB } from 'pdf-lib'
import fontkit from '@pdf-lib/fontkit'

export const A4 = { width: 595.28, height: 841.89 }
export const MARGIN = 42

export const ink = rgb(0.11, 0.1, 0.09)
export const muted = rgb(0.35, 0.33, 0.3)
export const line = rgb(0.78, 0.75, 0.7)
export const accent = rgb(0.07, 0.38, 0.29)
export const paper = rgb(1, 1, 1)

export interface PdfFonts {
  regular: PDFFont
  bold: PDFFont
}

export interface DrawContext {
  pdf: PDFDocument
  page: PDFPage
  fonts: PdfFonts
  y: number
}

let fontCache: { regular: ArrayBuffer; bold: ArrayBuffer } | null = null

async function loadFontBytes(): Promise<{ regular: ArrayBuffer; bold: ArrayBuffer }> {
  if (fontCache) return fontCache
  const [regular, bold] = await Promise.all([
    fetch(`${import.meta.env.BASE_URL}fonts/DokSamSans-Regular.ttf`).then((response) => {
      if (!response.ok) throw new Error('Не удалось загрузить шрифт PT Sans Regular')
      return response.arrayBuffer()
    }),
    fetch(`${import.meta.env.BASE_URL}fonts/DokSamSans-Bold.ttf`).then((response) => {
      if (!response.ok) throw new Error('Не удалось загрузить шрифт PT Sans Bold')
      return response.arrayBuffer()
    }),
  ])
  fontCache = { regular, bold }
  return fontCache
}

export async function createPdfDocument(): Promise<{ pdf: PDFDocument; fonts: PdfFonts; page: PDFPage }> {
  const pdf = await PDFDocument.create()
  pdf.registerFontkit(fontkit)
  const bytes = await loadFontBytes()
  const regular = await pdf.embedFont(bytes.regular, { subset: true })
  const bold = await pdf.embedFont(bytes.bold, { subset: true })
  const page = pdf.addPage([A4.width, A4.height])
  pdf.setTitle('ДокСам')
  pdf.setCreator('ДокСам')
  pdf.setProducer('ДокСам')
  return { pdf, fonts: { regular, bold }, page }
}

export function wrapText(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const paragraphs = (text || '').split('\n')
  const lines: string[] = []
  for (const paragraph of paragraphs) {
    const words = paragraph.split(/[^\S\u00a0\u202f]+/).filter(Boolean)
    if (words.length === 0) {
      lines.push('')
      continue
    }
    let current = ''
    for (const word of words) {
      const next = current ? `${current} ${word}` : word
      if (font.widthOfTextAtSize(next, size) <= maxWidth) {
        current = next
        continue
      }
      if (current) lines.push(current)
      if (font.widthOfTextAtSize(word, size) <= maxWidth) {
        current = word
      } else {
        let chunk = ''
        for (const char of word) {
          const trial = chunk + char
          if (font.widthOfTextAtSize(trial, size) <= maxWidth) chunk = trial
          else {
            if (chunk) lines.push(chunk)
            chunk = char
          }
        }
        current = chunk
      }
    }
    if (current) lines.push(current)
  }
  return lines.length ? lines : ['']
}

export function ensureSpace(ctx: DrawContext, needed: number): void {
  if (ctx.y - needed >= MARGIN) return
  ctx.page = ctx.pdf.addPage([A4.width, A4.height])
  ctx.y = A4.height - MARGIN
}

export function drawText(
  ctx: DrawContext,
  text: string,
  options: {
    x?: number
    size?: number
    bold?: boolean
    color?: RGB
    maxWidth?: number
    lineHeight?: number
  } = {},
): number {
  const size = options.size ?? 10
  const font = options.bold ? ctx.fonts.bold : ctx.fonts.regular
  const x = options.x ?? MARGIN
  const maxWidth = options.maxWidth ?? A4.width - MARGIN - x
  const lineHeight = options.lineHeight ?? size + 3
  const lines = wrapText(text, font, size, maxWidth)
  for (const lineText of lines) {
    ensureSpace(ctx, lineHeight)
    ctx.page.drawText(lineText, {
      x,
      y: ctx.y - size,
      size,
      font,
      color: options.color ?? ink,
    })
    ctx.y -= lineHeight
  }
  return lines.length
}

export function drawRule(ctx: DrawContext, color: RGB = line): void {
  ensureSpace(ctx, 10)
  ctx.page.drawLine({
    start: { x: MARGIN, y: ctx.y },
    end: { x: A4.width - MARGIN, y: ctx.y },
    thickness: 0.8,
    color,
  })
  ctx.y -= 12
}

export function drawKeyValue(ctx: DrawContext, label: string, value: string, labelWidth = 130): void {
  const size = 10
  const valueX = MARGIN + labelWidth
  const maxWidth = A4.width - MARGIN - valueX
  const lines = wrapText(value || '—', ctx.fonts.regular, size, maxWidth)
  ensureSpace(ctx, lines.length * 13 + 2)
  ctx.page.drawText(label, {
    x: MARGIN,
    y: ctx.y - size,
    size,
    font: ctx.fonts.regular,
    color: muted,
  })
  lines.forEach((lineText, index) => {
    ctx.page.drawText(lineText, {
      x: valueX,
      y: ctx.y - size - index * 13,
      size,
      font: ctx.fonts.regular,
      color: ink,
    })
  })
  ctx.y -= Math.max(1, lines.length) * 13 + 2
}

export async function downloadPdf(bytes: Uint8Array, filename: string): Promise<void> {
  const blob = new Blob([bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer], { type: 'application/pdf' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.rel = 'noopener'
  document.body.appendChild(link)
  link.click()
  link.remove()
  // Safari на iOS открывает blob не сразу, а иногда игнорирует download и показывает PDF во вкладке.
  // Если освободить ссылку сразу, PDF может не успеть открыться, поэтому ждём минуту.
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

export async function qrPngBytes(payload: string): Promise<Uint8Array> {
  const QRCode = await import('qrcode')
  const dataUrl = await QRCode.toDataURL(payload, {
    errorCorrectionLevel: 'M',
    margin: 1,
    width: 280,
    color: { dark: '#1c1915', light: '#ffffff' },
  })
  const base64 = dataUrl.split(',')[1]
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i)
  return bytes
}
