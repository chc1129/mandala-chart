/**
 * マンダラチャートのデータモデル。
 *
 * 9×9 マスを「9 個のブロック × 各 9 マス」で表す。
 * ブロック番号・マス番号はどちらも左上から右へ 0〜8（4 が中央）。
 *
 *   0 1 2
 *   3 4 5
 *   6 7 8
 *
 * 中央ブロック(4)の周囲 8 マスは「要素」で、外側ブロック b の中央マスと同じ内容になる。
 * そのため値は 1 か所（中央ブロック側）にだけ保存し、外側ブロックの中央マスは参照する。
 */

export const CENTER = 4
export const INDICES = [0, 1, 2, 3, 4, 5, 6, 7, 8] as const

export type Chart = {
  /** cells[block][cell] の文字 */
  cells: string[][]
  /** colors[block][cell] の背景色（'' は役割ごとの既定色） */
  colors: string[][]
  /** progress[block][cell] 行動の進み具合（0〜100 を PROGRESS_STEPS の段階で。行動マスでだけ使う） */
  progress: number[][]
}

function emptyGrid(): string[][] {
  return INDICES.map(() => INDICES.map(() => ''))
}

export function emptyProgress(): number[][] {
  return INDICES.map(() => INDICES.map(() => 0))
}

export function createEmptyChart(): Chart {
  return { cells: emptyGrid(), colors: emptyGrid(), progress: emptyProgress() }
}

/** 実際に値を保存している位置を返す（外側ブロックの中央マス → 中央ブロックの対応マス）。 */
export function resolveCell(block: number, cell: number): [number, number] {
  if (block !== CENTER && cell === CENTER) return [CENTER, block]
  return [block, cell]
}

export function getCell(chart: Chart, block: number, cell: number): string {
  const [b, c] = resolveCell(block, cell)
  return chart.cells[b][c]
}

export function setCell(chart: Chart, block: number, cell: number, value: string): Chart {
  const [b, c] = resolveCell(block, cell)
  const cells = chart.cells.map((row) => row.slice())
  cells[b][c] = value
  // 行動を消したら進み具合も戻す（あとで別の行動を書いたときに前の進み具合が残らないように）
  if (value.trim() === '' && chart.progress[b][c] !== 0) {
    const progress = chart.progress.map((row) => row.slice())
    progress[b][c] = 0
    return { ...chart, cells, progress }
  }
  return { ...chart, cells }
}

export function getColor(chart: Chart, block: number, cell: number): string {
  const [b, c] = resolveCell(block, cell)
  return chart.colors[b][c]
}

export function setColor(chart: Chart, block: number, cell: number, color: string): Chart {
  const [b, c] = resolveCell(block, cell)
  const colors = chart.colors.map((row) => row.slice())
  colors[b][c] = color
  return { ...chart, colors }
}

/** 背景色の候補（'' は既定色に戻す） */
export const PALETTE = [
  '',
  '#ffffff',
  '#ffd6d6',
  '#ffe4c2',
  '#fff4b8',
  '#d9f2d0',
  '#cdeef2',
  '#d6e4ff',
  '#e6dcff',
  '#ffd9ec',
  '#e5e7eb',
] as const

export type CellRole = 'goal' | 'element' | 'action'

/** マスの役割: 中心の目標 / 目標を支える要素 / 要素ごとの行動 */
export function cellRole(block: number, cell: number): CellRole {
  if (block === CENTER && cell === CENTER) return 'goal'
  if (block === CENTER || cell === CENTER) return 'element'
  return 'action'
}

export function placeholderFor(block: number, cell: number): string {
  const role = cellRole(block, cell)
  if (role === 'goal') return '達成したい目標'
  if (role === 'element') {
    const n = block === CENTER ? elementNumber(cell) : elementNumber(block)
    return `要素${n}`
  }
  return '行動'
}

/** 周囲 8 マスの位置 (0-8, 4 を除く) を 1〜8 の番号に変換 */
export function elementNumber(position: number): number {
  return position < CENTER ? position + 1 : position
}

/** 行動の進み具合の段階（%）。0 は未着手、100 は達成 */
export const PROGRESS_STEPS = [0, 25, 50, 75, 100] as const

export const PROGRESS_LABELS: Record<number, string> = {
  0: '未着手',
  25: '着手',
  50: '半分',
  75: 'もう少し',
  100: '達成',
}

/** 外から来た値をいちばん近い段階に丸める（数でなければ 0） */
export function snapProgress(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0
  const v = Math.min(100, Math.max(0, value))
  return PROGRESS_STEPS.reduce((best, step) => (Math.abs(step - v) < Math.abs(best - v) ? step : best), 0)
}

/** 次の段階（達成の次は未着手に戻る） */
export function nextProgress(value: number): number {
  const i = PROGRESS_STEPS.indexOf(snapProgress(value) as (typeof PROGRESS_STEPS)[number])
  return PROGRESS_STEPS[(i + 1) % PROGRESS_STEPS.length]
}

/** 行動マスの進み具合。文字が入っていない行動や行動マス以外は 0 */
export function getProgress(chart: Chart, block: number, cell: number): number {
  if (cellRole(block, cell) !== 'action' || chart.cells[block][cell].trim() === '') return 0
  return chart.progress[block][cell]
}

export function isDone(chart: Chart, block: number, cell: number): boolean {
  return getProgress(chart, block, cell) === 100
}

/** 行動マスの進み具合を変える（行動マス以外は何もしない） */
export function setProgress(chart: Chart, block: number, cell: number, value: number): Chart {
  const v = snapProgress(value)
  if (cellRole(block, cell) !== 'action' || chart.progress[block][cell] === v) return chart
  const progress = chart.progress.map((row) => row.slice())
  progress[block][cell] = v
  return { ...chart, progress }
}

export type Progress = {
  /** 文字が入っている行動の数 */
  total: number
  /** 進み具合の合計（% の合計。total 件すべて達成なら total × 100） */
  sum: number
  /** 段階ごとの行動の数（PROGRESS_STEPS と同じ順） */
  counts: number[]
}

function emptyProgressSummary(): Progress {
  return { total: 0, sum: 0, counts: PROGRESS_STEPS.map(() => 0) }
}

/** 要素ごとの進み具合（block は外側ブロック番号。文字が入っている行動だけを数える） */
export function blockProgress(chart: Chart, block: number): Progress {
  const p = emptyProgressSummary()
  if (block === CENTER) return p
  for (const cell of INDICES) {
    if (cell === CENTER || chart.cells[block][cell].trim() === '') continue
    const v = chart.progress[block][cell]
    p.total++
    p.sum += v
    p.counts[PROGRESS_STEPS.indexOf(v as (typeof PROGRESS_STEPS)[number])]++
  }
  return p
}

/** チャート全体の進み具合 */
export function chartProgress(chart: Chart): Progress {
  const total = emptyProgressSummary()
  for (const block of INDICES) {
    const p = blockProgress(chart, block)
    total.total += p.total
    total.sum += p.sum
    p.counts.forEach((n, i) => (total.counts[i] += n))
  }
  return total
}

/** 達成率（行動の進み具合の平均。0〜100 の整数。行動がなければ 0）。100 になるのは、すべて達成したときだけ */
export function progressPercent(p: Progress): number {
  if (p.total === 0) return 0
  return p.sum === p.total * 100 ? 100 : Math.min(99, Math.round(p.sum / p.total))
}

/** 進み具合の色（未着手の灰色 → 橙 → 黄 → 黄緑 → 達成の緑） */
export const PROGRESS_COLORS: Record<number, string> = {
  0: '#cbd5e1',
  25: '#f59e0b',
  50: '#eab308',
  75: '#84cc16',
  100: '#16a34a',
}
