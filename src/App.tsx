import { useEffect, useState } from 'react'
import { ActionBar } from './components/ActionBar'
import { BlockNavigator } from './components/BlockNavigator'
import { GoogleTasksPanel } from './components/GoogleTasksPanel'
import { ColorPalette } from './components/ColorPalette'
import { MandalaGrid, type CellPos } from './components/MandalaGrid'
import { createEmptyChart, getColor, setCell, setColor, type Chart } from './lib/chart'
import { decodeChart, isEmptyChart, readShareToken, stripShareToken } from './lib/share'
import { loadChart, saveChart } from './lib/storage'

export default function App() {
  const [chart, setChart] = useState(() => loadChart())
  const [focusBlock, setFocusBlock] = useState<number | null>(null)
  const [selected, setSelected] = useState<CellPos | null>(null)
  const [saveFailed, setSaveFailed] = useState(false)

  /** チャートを更新し、そのままブラウザに保存する */
  function update(next: Chart) {
    setChart(next)
    setSaveFailed(!saveChart(next))
  }

  // 共有リンク（URL の # または ?c=）から開いたときは、その内容を読み込む
  useEffect(() => {
    const token = readShareToken(location.href)
    if (!token) return
    let cancelled = false
    decodeChart(token).then((shared) => {
      if (cancelled) return
      history.replaceState(null, '', stripShareToken(location.href))
      if (!shared) {
        window.alert('共有リンクの内容を読み取れませんでした。')
        return
      }
      const local = loadChart()
      if (
        isEmptyChart(local) ||
        window.confirm('共有されたチャートを開きます。今このブラウザにある内容は置き換わります。よろしいですか？')
      ) {
        setChart(shared)
        setSaveFailed(!saveChart(shared))
      }
    })
    return () => {
      cancelled = true
    }
  }, [])

  const currentColor = selected ? getColor(chart, selected.block, selected.cell) : null

  function clearAll() {
    if (window.confirm('すべてのマスの文字と色を消去します。よろしいですか？')) {
      update(createEmptyChart())
      setSelected(null)
    }
  }

  return (
    <div className="app">
      <header className="header">
        <h1>マンダラチャート</h1>
        <p className="lead">
          中央に目標、その周りに8つの要素、外側の各ブロックに要素ごとの行動を書き込みます。
        </p>
      </header>
      <div className="toolbar">
        <BlockNavigator focusBlock={focusBlock} onSelect={setFocusBlock} />
        <ColorPalette
          current={currentColor}
          onPick={(color) => {
            if (selected) update(setColor(chart, selected.block, selected.cell, color))
          }}
        />
      </div>
      <ActionBar chart={chart} />
      <GoogleTasksPanel chart={chart} />
      <main>
        <MandalaGrid
          chart={chart}
          focusBlock={focusBlock}
          selected={selected}
          onSelect={setSelected}
          onCellChange={(b, c, v) => update(setCell(chart, b, c, v))}
        />
      </main>
      <footer className="footer">
        <span className={saveFailed ? 'save-status is-error' : 'save-status'}>
          {saveFailed
            ? 'このブラウザでは自動保存できませんでした'
            : '入力内容はこのブラウザに自動保存されます'}
        </span>
        <button type="button" className="clear-button" onClick={clearAll}>
          すべて消去
        </button>
      </footer>
    </div>
  )
}
