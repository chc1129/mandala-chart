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
  /** done[block][cell] 行動を達成したか（行動マスでだけ使う） */
  done: boolean[][]
}

function emptyGrid(): string[][] {
  return INDICES.map(() => INDICES.map(() => ''))
}

export function emptyDone(): boolean[][] {
  return INDICES.map(() => INDICES.map(() => false))
}

export function createEmptyChart(): Chart {
  return { cells: emptyGrid(), colors: emptyGrid(), done: emptyDone() }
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
  // 行動を消したら達成のしるしも外す（あとで別の行動を書いたときに達成のまま残らないように）
  if (value.trim() === '' && chart.done[b][c]) {
    const done = chart.done.map((row) => row.slice())
    done[b][c] = false
    return { ...chart, cells, done }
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

/** 行動マスの達成。文字が入っていない行動は達成にしない */
export function isDone(chart: Chart, block: number, cell: number): boolean {
  if (cellRole(block, cell) !== 'action') return false
  return chart.done[block][cell] && chart.cells[block][cell].trim() !== ''
}

/** 行動マスの達成を切り替える（行動マス以外は何もしない） */
export function setDone(chart: Chart, block: number, cell: number, value: boolean): Chart {
  if (cellRole(block, cell) !== 'action' || chart.done[block][cell] === value) return chart
  const done = chart.done.map((row) => row.slice())
  done[block][cell] = value
  return { ...chart, done }
}

export type Progress = {
  /** 達成した行動の数 */
  done: number
  /** 文字が入っている行動の数 */
  total: number
}

/** 要素ごとの達成状況（block は外側ブロック番号。文字が入っている行動だけを数える） */
export function blockProgress(chart: Chart, block: number): Progress {
  let done = 0
  let total = 0
  if (block === CENTER) return { done, total }
  for (const cell of INDICES) {
    if (cell === CENTER || chart.cells[block][cell].trim() === '') continue
    total++
    if (chart.done[block][cell]) done++
  }
  return { done, total }
}

/** チャート全体の達成状況 */
export function chartProgress(chart: Chart): Progress {
  let done = 0
  let total = 0
  for (const block of INDICES) {
    const p = blockProgress(chart, block)
    done += p.done
    total += p.total
  }
  return { done, total }
}

/** 達成率（0〜100 の整数。行動がなければ 0） */
export function progressPercent(p: Progress): number {
  return p.total === 0 ? 0 : Math.round((p.done / p.total) * 100)
}
