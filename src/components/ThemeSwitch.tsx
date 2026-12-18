import { useEffect, useState } from 'react'
import {
  THEME_COLOR,
  THEME_PREFS,
  loadThemePref,
  resolveTheme,
  saveThemePref,
  type ThemePref,
} from '../lib/theme'

const LABELS: Record<ThemePref, string> = { system: '自動', light: 'ライト', dark: 'ダーク' }

const darkQuery = () => window.matchMedia('(prefers-color-scheme: dark)')

/** ライト／ダーク／自動（OS に合わせる）を切り替える */
export function ThemeSwitch() {
  const [pref, setPref] = useState<ThemePref>(loadThemePref)
  const [systemDark, setSystemDark] = useState(() => darkQuery().matches)

  // OS の設定が変わったら「自動」のときに追従する
  useEffect(() => {
    const mq = darkQuery()
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  const theme = resolveTheme(pref, systemDark)
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[theme])
  }, [theme])

  return (
    <div className="theme-switch" role="group" aria-label="表示テーマ">
      {THEME_PREFS.map((p) => (
        <button
          key={p}
          type="button"
          className={pref === p ? 'is-active' : undefined}
          aria-pressed={pref === p}
          onClick={() => {
            setPref(p)
            saveThemePref(p)
          }}
        >
          {LABELS[p]}
        </button>
      ))}
    </div>
  )
}
