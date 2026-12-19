import {
  CENTER,
  INDICES,
  PROGRESS_COLORS,
  blockProgress,
  cellRole,
  chartProgress,
  getCell,
  getColor,
  getProgress,
  progressPercent,
  type Chart,
} from './chart.ts'

const ROLE_BG = { goal: '#fff4d6', element: '#e8eef8', action: '#ffffff' } as const
const DONE = '#15803d'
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
      const badge = badgeText(chart, block, cell)
      const level = getProgress(chart, block, cell)
      const done = level === 100
      if (text) {
        drawCellText(ctx, text, x, y, cellSize, role === 'action' ? 400 : role === 'element' ? 600 : 700, {
          done,
          bottomSpace: badge ? cellSize * 0.14 : 0,
        })
      }
      if (level > 0) drawProgress(ctx, x, y, cellSize, level)
      if (badge) {
        ctx.fillStyle = DONE
        ctx.font = `700 ${cellSize * 0.1}px ${FONT}`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'alphabetic'
        ctx.fillText(badge, x + cellSize / 2, y + cellSize * 0.93)
      }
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

/** 要素マスの「達成数/行動数」と目標マスの達成率（行動がなければ null） */
function badgeText(chart: Chart, block: number, cell: number): string | null {
  const role = cellRole(block, cell)
  if (role === 'action') return null
  const p = role === 'goal' ? chartProgress(chart) : blockProgress(chart, block === CENTER ? cell : block)
  if (!p.total) return null
  return role === 'goal' ? `達成率 ${progressPercent(p)}%` : `${progressPercent(p)}%`
}

/** 行動マスの右上に進み具合の扇形（達成ならチェック）を、下端に進み具合の線を描く */
function drawProgress(ctx: CanvasRenderingContext2D, x: number, y: number, cellSize: number, level: number) {
  const color = PROGRESS_COLORS[level]
  const r = cellSize * 0.08
  const cx = x + cellSize - r - cellSize * 0.04
  const cy = y + r + cellSize * 0.04
  ctx.fillStyle = '#ffffff'
  ctx.beginPath()
  ctx.arc(cx, cy, r, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(cx, cy)
  ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * level) / 100)
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = color
  ctx.lineWidth = Math.max(1, r * 0.12)
  ctx.beginPath()
  ctx.arc(cx, cy, r, 0, Math.PI * 2)
  ctx.stroke()
  // 下端の線
  ctx.fillRect(x, y + cellSize - cellSize * 0.03, (cellSize * level) / 100, cellSize * 0.03)
  if (level < 100) return
  ctx.strokeStyle = '#ffffff'
  ctx.lineWidth = r * 0.32
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.beginPath()
  ctx.moveTo(cx - r * 0.45, cy + r * 0.02)
  ctx.lineTo(cx - r * 0.1, cy + r * 0.38)
  ctx.lineTo(cx + r * 0.5, cy - r * 0.35)
  ctx.stroke()
  ctx.lineCap = 'butt'
  ctx.lineJoin = 'miter'
}

function drawCellText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  cellSize: number,
  weight: number,
  { done = false, bottomSpace = 0 }: { done?: boolean; bottomSpace?: number } = {},
) {
  const pad = cellSize * 0.08
  const maxW = cellSize - pad * 2
  const maxH = cellSize - pad * 2 - bottomSpace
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
  ctx.fillStyle = done ? '#6b7280' : '#1f2937'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const top = y + (cellSize - bottomSpace) / 2 - ((lines.length - 1) * lineH) / 2
  lines.forEach((l, i) => {
    const cx = x + cellSize / 2
    const ly = top + i * lineH
    ctx.fillText(l, cx, ly)
    // 達成した行動には取り消し線を引く
    if (done && l) {
      const w = ctx.measureText(l).width
      ctx.strokeStyle = '#6b7280'
      ctx.lineWidth = Math.max(1, fontSize * 0.08)
      line(ctx, cx - w / 2, ly, cx + w / 2, ly)
    }
  })
}
