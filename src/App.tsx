import { useState } from 'react'
import { BlockNavigator } from './components/BlockNavigator'
import { MandalaGrid } from './components/MandalaGrid'
import { createEmptyChart, setCell } from './lib/chart'

export default function App() {
  const [chart, setChart] = useState(createEmptyChart)
  const [focusBlock, setFocusBlock] = useState<number | null>(null)

  return (
    <div className="app">
      <header className="header">
        <h1>マンダラチャート</h1>
        <p className="lead">
          中央に目標、その周りに8つの要素、外側の各ブロックに要素ごとの行動を書き込みます。
        </p>
      </header>
      <BlockNavigator focusBlock={focusBlock} onSelect={setFocusBlock} />
      <main>
        <MandalaGrid
          chart={chart}
          focusBlock={focusBlock}
          onCellChange={(b, c, v) => setChart((prev) => setCell(prev, b, c, v))}
        />
      </main>
    </div>
  )
}
