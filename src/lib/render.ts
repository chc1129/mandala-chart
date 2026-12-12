import { INDICES, cellRole, getCell, getColor, type Chart } from './chart.ts'

const ROLE_BG = { goal: '#fff4d6', element: '#e8eef8', action: '#ffffff' } as const
const FONT = "'Hiragino Sans', 'Noto Sans JP', 'Yu Gothic', system-ui, sans-serif"

/** 1 行に収まるように文字列を折り返す（日本語は 1 文字単位、改行は維持） */
export function wrapText(text: string, maxWidth: number, measure: (s: string) => number): string[] {
  const lines: string[] = []
  for (const para of text.split('\n')) {
    let line = ''
    for (const ch of Array.from(para)) {
      if (line && measure(line + ch) > maxWidth) {
        lines.push(line)
        line = ch
      } else {
        line += ch
      }
    }
    lines.push(line)
  }
  return lines
}

/**
 * チャートを Canvas に描く。画面の textarea ではなく専用に描画するので、
 * 書き出し画像にプレースホルダーや選択枠が混ざらない。
 */
export function renderChart(chart: Chart, size = 1800): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!

  const margin = Math.round(size * 0.02)
  const grid = size - margin * 2
  const cellSize = grid / 9

  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, size, size)

  for (const block of INDICES) {
    for (const cell of INDICES) {
      const row = Math.floor(block / 3) * 3 + Math.floor(cell / 3)
      const col = (block % 3) * 3 + (cell % 3)
      const x = margin + col * cellSize
      const y = margin + row * cellSize
      const role = cellRole(block, cell)

      ctx.fillStyle = getColor(chart, block, cell) || ROLE_BG[role]
      ctx.fillRect(x, y, cellSize, cellSize)

      const text = getCell(chart, block, cell).trim()
      if (!text) continue
      drawCellText(ctx, text, x, y, cellSize, role === 'action' ? 400 : role === 'element' ? 600 : 700)
    }
  }

  // 細線（マス）→ 太線（ブロック）の順に描く
  ctx.strokeStyle = '#9aa5b5'
  ctx.lineWidth = Math.max(1, size / 900)
  for (let i = 0; i <= 9; i++) {
    line(ctx, margin + i * cellSize, margin, margin + i * cellSize, margin + grid)
    line(ctx, margin, margin + i * cellSize, margin + grid, margin + i * cellSize)
  }
  ctx.strokeStyle = '#374151'
  ctx.lineWidth = Math.max(2, size / 300)
  for (let i = 0; i <= 3; i++) {
    const p = margin + i * cellSize * 3
    line(ctx, p, margin, p, margin + grid)
    line(ctx, margin, p, margin + grid, p)
  }
  // 中央ブロックを少し強調
  ctx.strokeRect(margin + cellSize * 3, margin + cellSize * 3, cellSize * 3, cellSize * 3)
  return canvas
}

function line(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number) {
  ctx.beginPath()
  ctx.moveTo(x1, y1)
  ctx.lineTo(x2, y2)
  ctx.stroke()
}

function drawCellText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  cellSize: number,
  weight: number,
) {
  const pad = cellSize * 0.08
  const maxW = cellSize - pad * 2
  const maxH = cellSize - pad * 2
  // 収まるまで文字を小さくする
  let fontSize = cellSize * 0.16
  let lines: string[] = []
  for (; fontSize > cellSize * 0.06; fontSize *= 0.9) {
    ctx.font = `${weight} ${fontSize}px ${FONT}`
    lines = wrapText(text, maxW, (s) => ctx.measureText(s).width)
    if (lines.length * fontSize * 1.25 <= maxH) break
  }
  const lineH = fontSize * 1.25
  const maxLines = Math.max(1, Math.floor(maxH / lineH))
  if (lines.length > maxLines) {
    lines = lines.slice(0, maxLines)
    lines[maxLines - 1] = lines[maxLines - 1].slice(0, -1) + '…'
  }
  ctx.fillStyle = '#1f2937'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const top = y + cellSize / 2 - ((lines.length - 1) * lineH) / 2
  lines.forEach((l, i) => ctx.fillText(l, x + cellSize / 2, top + i * lineH))
}
