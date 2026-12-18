/**
 * 表示テーマ（ライト／ダーク）。
 * 'system' は OS の設定に合わせる。選んだテーマはブラウザに保存する。
 * index.html の先頭スクリプトも同じキー・同じ規則で、描画前にテーマを当てている（ちらつき防止）。
 */

export type ThemePref = 'system' | 'light' | 'dark'
export type Theme = 'light' | 'dark'

export const THEME_KEY = 'mandala-chart:theme'
export const THEME_PREFS: readonly ThemePref[] = ['system', 'light', 'dark']

/** ブラウザのアドレスバーなどの色（<meta name="theme-color">） */
export const THEME_COLOR: Record<Theme, string> = { light: '#2b4c7e', dark: '#111827' }

export function parseThemePref(value: string | null): ThemePref {
  return value === 'light' || value === 'dark' ? value : 'system'
}

export function resolveTheme(pref: ThemePref, systemDark: boolean): Theme {
  if (pref === 'system') return systemDark ? 'dark' : 'light'
  return pref
}

export function loadThemePref(storage: Pick<Storage, 'getItem'> = localStorage): ThemePref {
  try {
    return parseThemePref(storage.getItem(THEME_KEY))
  } catch {
    return 'system'
  }
}

export function saveThemePref(pref: ThemePref, storage: Pick<Storage, 'setItem' | 'removeItem'> = localStorage) {
  try {
    if (pref === 'system') storage.removeItem(THEME_KEY)
    else storage.setItem(THEME_KEY, pref)
  } catch {
    // 保存できなくても、今開いている画面のテーマは切り替わる
  }
}
