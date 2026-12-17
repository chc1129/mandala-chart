/**
 * 元に戻す / やり直しのための編集履歴。
 *
 * 同じマスへの続けての入力は 1 回の操作としてまとめる（1 文字ずつ戻らないように）。
 * まとめるのは「同じ group で、前の編集から MERGE_WINDOW_MS 以内」の変更だけ。
 */

/** 続けての入力を 1 回の操作にまとめる間隔 */
export const MERGE_WINDOW_MS = 1000
/** 覚えておく操作の数 */
export const HISTORY_LIMIT = 100

export type History<T> = {
  past: T[]
  present: T
  future: T[]
  /** 直前の編集のまとめ用キー（null ならまとめない） */
  lastGroup: string | null
  lastAt: number
}

export function createHistory<T>(present: T): History<T> {
  return { past: [], present, future: [], lastGroup: null, lastAt: 0 }
}

export type EditOptions = {
  /** 同じ値どうしの続けての編集を 1 回にまとめる（例: 同じマスへの入力） */
  group?: string
  /** 編集した時刻（ミリ秒） */
  at: number
}

/** 新しい状態を記録する。やり直しの候補は消える */
export function record<T>(h: History<T>, next: T, { group, at }: EditOptions): History<T> {
  if (next === h.present) return h
  const merge = group != null && group === h.lastGroup && at - h.lastAt <= MERGE_WINDOW_MS
  return {
    past: merge ? h.past : [...h.past, h.present].slice(-HISTORY_LIMIT),
    present: next,
    future: [],
    lastGroup: group ?? null,
    lastAt: at,
  }
}

export function canUndo<T>(h: History<T>): boolean {
  return h.past.length > 0
}

export function canRedo<T>(h: History<T>): boolean {
  return h.future.length > 0
}

export function undo<T>(h: History<T>): History<T> {
  if (!canUndo(h)) return h
  return {
    past: h.past.slice(0, -1),
    present: h.past[h.past.length - 1],
    future: [h.present, ...h.future],
    lastGroup: null,
    lastAt: 0,
  }
}

export function redo<T>(h: History<T>): History<T> {
  if (!canRedo(h)) return h
  return {
    past: [...h.past, h.present],
    present: h.future[0],
    future: h.future.slice(1),
    lastGroup: null,
    lastAt: 0,
  }
}

/** キー操作が「元に戻す」「やり直し」のどちらか（どちらでもなければ null） */
export function historyShortcut(e: {
  key: string
  ctrlKey: boolean
  metaKey: boolean
  shiftKey: boolean
  altKey: boolean
}): 'undo' | 'redo' | null {
  if (!(e.ctrlKey || e.metaKey) || e.altKey) return null
  const key = e.key.toLowerCase()
  if (key === 'z') return e.shiftKey ? 'redo' : 'undo'
  if (key === 'y' && !e.shiftKey) return 'redo'
  return null
}
