import type { Direction } from './chart.ts'

const ARROWS: Record<string, Direction> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
}

export type KeyInfo = {
  key: string
  shiftKey: boolean
  ctrlKey: boolean
  altKey: boolean
  metaKey: boolean
  isComposing: boolean
}

/**
 * 矢印キーでとなりのマスへ移るかどうか。
 * マスの中で文字カーソルを動かせるうちはカーソル移動を優先し、端まで来たらマスを移る。
 * - ←: カーソルが先頭 / →: カーソルが末尾
 * - ↑: カーソルより前に改行がない / ↓: カーソルより後に改行がない
 * 文字を範囲選択中・修飾キー付き・日本語変換中は移らない。
 */
export function arrowMove(
  e: KeyInfo,
  value: string,
  selectionStart: number,
  selectionEnd: number,
): Direction | null {
  const dir = ARROWS[e.key]
  if (!dir) return null
  if (e.shiftKey || e.ctrlKey || e.altKey || e.metaKey || e.isComposing) return null
  if (selectionStart !== selectionEnd) return null
  const pos = selectionStart
  switch (dir) {
    case 'left':
      return pos === 0 ? dir : null
    case 'right':
      return pos === value.length ? dir : null
    case 'up':
      return value.lastIndexOf('\n', pos - 1) === -1 ? dir : null
    case 'down':
      return value.indexOf('\n', pos) === -1 ? dir : null
  }
}
