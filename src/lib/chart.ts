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
}

function emptyGrid(): string[][] {
  return INDICES.map(() => INDICES.map(() => ''))
}

export function createEmptyChart(): Chart {
  return { cells: emptyGrid(), colors: emptyGrid() }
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

export type Direction = 'up' | 'down' | 'left' | 'right'

const DELTA: Record<Direction, [number, number]> = {
  up: [-1, 0],
  down: [1, 0],
  left: [0, -1],
  right: [0, 1],
}

/** 9×9 全体で見たときの行・列（0〜8） */
export function toRowCol(block: number, cell: number): [number, number] {
  return [Math.floor(block / 3) * 3 + Math.floor(cell / 3), (block % 3) * 3 + (cell % 3)]
}

export function fromRowCol(row: number, col: number): [number, number] {
  return [Math.floor(row / 3) * 3 + Math.floor(col / 3), (row % 3) * 3 + (col % 3)]
}

/** となりのマス（ブロックをまたいでもよい）。チャートの端なら null */
export function neighborCell(block: number, cell: number, dir: Direction): [number, number] | null {
  const [row, col] = toRowCol(block, cell)
  const [dr, dc] = DELTA[dir]
  const r = row + dr
  const c = col + dc
  if (r < 0 || r > 8 || c < 0 || c > 8) return null
  return fromRowCol(r, c)
}
