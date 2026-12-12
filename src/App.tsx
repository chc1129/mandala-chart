import { useState } from 'react'
import { BlockNavigator } from './components/BlockNavigator'
import { ColorPalette } from './components/ColorPalette'
import { MandalaGrid, type CellPos } from './components/MandalaGrid'
import { createEmptyChart, getColor, setCell, setColor, type Chart } from './lib/chart'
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
