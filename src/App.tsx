import { useCallback, useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { ActionBar } from './components/ActionBar'
import { BlockNavigator } from './components/BlockNavigator'
import { GoogleTasksPanel } from './components/GoogleTasksPanel'
import { ColorPalette } from './components/ColorPalette'
import { MandalaGrid, type CellPos } from './components/MandalaGrid'
import { HistoryButtons } from './components/HistoryButtons'
import {
  createEmptyChart,
  getColor,
  neighborCell,
  resolveCell,
  setCell,
  setColor,
  type Chart,
  type Direction,
} from './lib/chart'
import { canRedo, canUndo, createHistory, historyShortcut, record, redo, undo, type History } from './lib/history'
import { decodeChart, isEmptyChart, readShareToken, stripShareToken } from './lib/share'
import { loadChart, saveChart } from './lib/storage'

type HistoryAction =
  | { type: 'edit'; chart: Chart; group?: string; at: number }
  | { type: 'undo' }
  | { type: 'redo' }

function historyReducer(h: History<Chart>, action: HistoryAction): History<Chart> {
  switch (action.type) {
    case 'edit':
      return record(h, action.chart, { group: action.group, at: action.at })
    case 'undo':
      return undo(h)
    case 'redo':
      return redo(h)
  }
}

/** ショートカットをチャートの元に戻す・やり直しに使ってよい場所か（他の入力欄では標準の動きのままにする） */
function isChartShortcutTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return true
  if (target.classList.contains('cell')) return true
  return !(target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target.isContentEditable)
}

export default function App() {
  const [edits, setEdits] = useState(() => createHistory(loadChart()))
  // キー操作など、どの描画のクロージャからでも最新の履歴を読めるようにする
  const editsRef = useRef(edits)
  const chart = edits.present
  const [focusBlock, setFocusBlock] = useState<number | null>(null)
  const [selected, setSelected] = useState<CellPos | null>(null)
  const [saveFailed, setSaveFailed] = useState(false)

  /** 履歴を進め、内容が変わったらブラウザに保存する */
  const dispatch = useCallback((action: HistoryAction) => {
    const prev = editsRef.current
    const next = historyReducer(prev, action)
    if (next === prev) return
    editsRef.current = next
    setEdits(next)
    if (next.present !== prev.present) setSaveFailed(!saveChart(next.present))
  }, [])

  /** チャートを更新する（履歴に残り、ブラウザに自動保存される） */
  function update(next: Chart, group?: string) {
    dispatch({ type: 'edit', chart: next, group, at: Date.now() })
  }

  // Ctrl+Z / Ctrl+Shift+Z / Ctrl+Y（Mac は ⌘）で元に戻す・やり直し
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.isComposing) return
      const action = historyShortcut(e)
      if (!action || !isChartShortcutTarget(e.target)) return
      e.preventDefault()
      dispatch({ type: action })
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [dispatch])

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
        dispatch({ type: 'edit', chart: shared, at: Date.now() })
      }
    })
    return () => {
      cancelled = true
    }
  }, [dispatch])

  const currentColor = selected ? getColor(chart, selected.block, selected.cell) : null

  /** 矢印キーでとなりのマスへ移る。1 ブロック拡大表示では、となりのブロックに表示を切り替える */
  function moveFrom(block: number, cell: number, dir: Direction) {
    const next = neighborCell(block, cell, dir)
    if (!next) return
    const [nb, nc] = next
    if (focusBlock !== null && focusBlock !== nb) flushSync(() => setFocusBlock(nb))
    const el = document.querySelector<HTMLTextAreaElement>(`.cell[data-block="${nb}"][data-cell="${nc}"]`)
    if (!el) return
    el.focus()
    // 右・下へ移ったらカーソルを先頭に、左・上へ移ったら末尾に置く
    const pos = dir === 'right' || dir === 'down' ? 0 : el.value.length
    el.setSelectionRange(pos, pos)
  }

  function clearAll() {
    if (window.confirm('すべてのマスの文字と色を消去します。よろしいですか？（「元に戻す」で戻せます）')) {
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
        <HistoryButtons
          canUndo={canUndo(edits)}
          canRedo={canRedo(edits)}
          onUndo={() => dispatch({ type: 'undo' })}
          onRedo={() => dispatch({ type: 'redo' })}
        />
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
          onMove={moveFrom}
          onCellChange={(b, c, v) => update(setCell(chart, b, c, v), `cell:${resolveCell(b, c).join('-')}`)}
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
