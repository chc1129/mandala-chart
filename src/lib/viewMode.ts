/**
 * 画面の表示モード。
 * - 'edit'（作る）: チャートの文字と色だけを表示する。進み具合の表示は出さない。
 * - 'progress'（進捗）: 行動マスに進み具合（右上の丸・下端の線）を出し、進み具合を付けられる。
 * 達成率の円グラフはどちらのモードでもチャートの上には出さず、ポップアップにまとめる。
 */
export type ViewMode = 'edit' | 'progress'

export const VIEW_MODE_KEY = 'mandala-chart:view'

export function parseViewMode(value: string | null): ViewMode {
  return value === 'progress' ? 'progress' : 'edit'
}

export function loadViewMode(storage: Pick<Storage, 'getItem'> = localStorage): ViewMode {
  try {
    return parseViewMode(storage.getItem(VIEW_MODE_KEY))
  } catch {
    return 'edit'
  }
}

export function saveViewMode(mode: ViewMode, storage: Pick<Storage, 'setItem'> = localStorage): void {
  try {
    storage.setItem(VIEW_MODE_KEY, mode)
  } catch {
    // 覚えられなくても、今開いている画面のモードは切り替わる
  }
}
