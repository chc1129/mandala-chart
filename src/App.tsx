import { useCallback, useEffect, useRef, useState } from 'react'
import { ActionBar } from './components/ActionBar'
import { BlockNavigator } from './components/BlockNavigator'
import { CelebrationDialog } from './components/CelebrationDialog'
import { ChartSwitcher } from './components/ChartSwitcher'
import { GoogleTasksPanel } from './components/GoogleTasksPanel'
import { ColorPalette } from './components/ColorPalette'
import { MandalaGrid, type CellPos } from './components/MandalaGrid'
import { HistoryButtons } from './components/HistoryButtons'
import { ThemeSwitch } from './components/ThemeSwitch'
import { ModeBar } from './components/ModeBar'
import { ProgressDialog } from './components/ProgressDialog'
import { TemplateDialog } from './components/TemplateDialog'
import { TopGoal } from './components/TopGoal'
import { chartFromTemplate, type ChartTemplate } from './lib/templates'
import { isGoalAchieved, justAchieved, loadCelebration, saveCelebration } from './lib/celebration'
import { cellRole, chartProgress, createEmptyChart, getCell, getColor, getProgress, resolveCell, setCell, setColor, setProgress, type Chart } from './lib/chart'
import { canRedo, canUndo, createHistory, historyShortcut, record, redo, undo, type History } from './lib/history'
import { decodeChart, isEmptyChart, readShareToken, stripShareToken } from './lib/share'
import {
  LIBRARY_KEY,
  UNTITLED,
  addChartEntry,
  chartTitle,
  loadChartData,
  loadLibrary,
  neighborAfterRemove,
  readCharts,
  removeChartEntry,
  renameChartEntry,
  saveActiveId,
  saveChartEntry,
  setChartPriority,
  topPriorityChart,
  type ChartMeta,
} from './lib/library'
import { loadViewMode, saveViewMode, type ViewMode } from './lib/viewMode'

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
  const [initial] = useState(() => loadLibrary())
  const [charts, setCharts] = useState<ChartMeta[]>(initial.charts)
  const [activeId, setActiveId] = useState(initial.activeId)
  const activeIdRef = useRef(activeId)
  const [edits, setEdits] = useState(() => createHistory(loadChartData(initial.activeId)))
  // キー操作など、どの描画のクロージャからでも最新の履歴を読めるようにする
  const editsRef = useRef(edits)
  // 切り替える前のチャートの編集履歴（戻ってきたときも「元に戻す」が使えるように）
  const historiesRef = useRef(new Map<string, History<Chart>>())
  const chart = edits.present
  const [focusBlock, setFocusBlock] = useState<number | null>(null)
  const [selected, setSelected] = useState<CellPos | null>(null)
  const [saveFailed, setSaveFailed] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  // 「作る」ときはチャートだけ、「進捗」のときだけ進み具合を出す
  const [mode, setMode] = useState<ViewMode>(() => loadViewMode())
  const [dashboardOpen, setDashboardOpen] = useState(false)
  const [templatesOpen, setTemplatesOpen] = useState(false)
  // お祝いモード: オンなら、行動がすべて達成になったときにお祝いの画面を出す
  const [celebration, setCelebration] = useState(() => loadCelebration())
  const [celebrating, setCelebrating] = useState(false)

  function changeMode(next: ViewMode) {
    setMode(next)
    saveViewMode(next)
  }

  function changeCelebration(on: boolean) {
    setCelebration(on)
    saveCelebration(on)
  }

  const activeMeta = charts.find((c) => c.id === activeId) ?? { id: activeId, name: '', goal: '', updatedAt: 0, priority: 0 }
  const title = chartTitle(activeMeta)
  /** ファイル名に使う名前（無題なら付けない） */
  const fileTitle = title === UNTITLED ? '' : title

  /** 履歴を進め、内容が変わったらブラウザに保存する */
  const dispatch = useCallback((action: HistoryAction) => {
    const prev = editsRef.current
    const next = historyReducer(prev, action)
    if (next === prev) return
    editsRef.current = next
    setEdits(next)
    if (next.present !== prev.present) {
      const result = saveChartEntry(activeIdRef.current, next.present)
      setCharts(result.charts)
      setSaveFailed(!result.ok)
    }
  }, [])

  /** 別のチャートを開く（今のチャートの編集履歴は覚えておく） */
  const openChart = useCallback((id: string, { keepCurrent = true } = {}) => {
    if (keepCurrent) historiesRef.current.set(activeIdRef.current, editsRef.current)
    const h = historiesRef.current.get(id) ?? createHistory(loadChartData(id))
    historiesRef.current.delete(id)
    editsRef.current = h
    setEdits(h)
    activeIdRef.current = id
    setActiveId(id)
    saveActiveId(id)
    setSelected(null)
    setFocusBlock(null)
  }, [])

  /** チャートを新しく追加して開く */
  const addChart = useCallback(
    (next: Chart, name: string, opts?: { keepCurrent?: boolean }) => {
      const result = addChartEntry(next, name)
      setCharts(result.charts)
      if (!result.ok) setSaveFailed(true)
      openChart(result.id, opts)
    },
    [openChart],
  )

  // 別のタブでチャートを追加・名前変更・削除したら一覧に反映する
  useEffect(() => {
    function onStorage(e: StorageEvent) {
      if (e.key !== LIBRARY_KEY) return
      const latest = readCharts()
      setCharts((prev) => {
        if (latest.some((c) => c.id === activeIdRef.current)) return latest
        // 開いているチャートが別のタブで消されても、次に編集したときに一覧へ戻るので表示は残す
        const mine = prev.find((c) => c.id === activeIdRef.current)
        return mine ? [...latest, mine] : latest
      })
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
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
      if (isEmptyChart(editsRef.current.present)) {
        dispatch({ type: 'edit', chart: shared, at: Date.now() })
      } else {
        // 今のチャートは残したまま、共有されたチャートを新しく追加する
        addChart(shared, '')
        setNotice('共有されたチャートを新しいチャートとして追加しました。')
      }
    })
    return () => {
      cancelled = true
    }
  }, [dispatch, addChart])

  const currentColor = selected ? getColor(chart, selected.block, selected.cell) : null
  // 選んでいるのが文字の入った行動マスなら、その進み具合（それ以外は null）
  const selectedProgress =
    selected && cellRole(selected.block, selected.cell) === 'action' && getCell(chart, selected.block, selected.cell).trim()
      ? getProgress(chart, selected.block, selected.cell)
      : null

  function changeProgress(block: number, cell: number, value: number) {
    const next = setProgress(chart, block, cell, value)
    update(next)
    if (celebration && justAchieved(chart, next)) setCelebrating(true)
  }

  function clearAll() {
    if (window.confirm(`「${title}」のすべてのマスの文字・色・進み具合を消去します。よろしいですか？（「元に戻す」で戻せます）`)) {
      update(createEmptyChart())
      setSelected(null)
    }
  }

  /** JSON から読み込んだチャートを開く。今のチャートが空ならそこに入れ、空でなければ新しいチャートとして追加する */
  function importChart(next: Chart, name: string): 'replaced' | 'added' {
    if (isEmptyChart(chart)) {
      update(next)
      if (name && !activeMeta.name) renameChart(name)
      setSelected(null)
      return 'replaced'
    }
    addChart(next, name)
    setNotice('JSON を新しいチャートとして読み込みました。今まで開いていたチャートはそのまま残っています。')
    return 'added'
  }

  /** 記入例・テンプレートから始める。今のチャートが空ならそこに入れ、空でなければ新しいチャートとして追加する */
  function applyTemplate(template: ChartTemplate) {
    setTemplatesOpen(false)
    const next = chartFromTemplate(template)
    // 記入例は見本だとわかる名前を付け、テンプレートは書いた目標が名前になるようにする
    const name = template.kind === 'example' ? template.title : ''
    if (isEmptyChart(chart)) {
      update(next)
      if (name && !activeMeta.name) renameChart(name)
      setSelected(null)
      setFocusBlock(null)
    } else {
      addChart(next, name)
    }
    setNotice(
      template.kind === 'example'
        ? `記入例「${template.title.replace(/^記入例：/, '')}」を開きました。自由に書き換えて使えます。`
        : `テンプレート「${template.title}」を開きました。中央に目標、外側のブロックに行動を書き足してください。`,
    )
  }

  function renameChart(name: string) {
    const result = renameChartEntry(activeIdRef.current, name)
    setCharts(result.charts)
    if (!result.ok) setSaveFailed(true)
  }

  function changePriority(priority: number) {
    const result = setChartPriority(activeIdRef.current, priority)
    setCharts(result.charts)
    if (!result.ok) setSaveFailed(true)
  }

  function duplicateChart() {
    addChart(chart, `${title}のコピー`)
    setNotice(`「${title}」を複製しました。`)
  }

  function deleteChart() {
    if (
      !isEmptyChart(chart) &&
      !window.confirm(`「${title}」を削除します。削除したチャートは元に戻せません。よろしいですか？`)
    ) {
      return
    }
    const id = activeIdRef.current
    const result = removeChartEntry(id)
    historiesRef.current.delete(id)
    const nextId = neighborAfterRemove(charts, id, result.charts)
    if (nextId) {
      setCharts(result.charts)
      openChart(nextId, { keepCurrent: false })
    } else {
      // 最後の 1 つを消したときは空のチャートを用意する
      addChart(createEmptyChart(), '', { keepCurrent: false })
    }
    setNotice(`「${title}」を削除しました。`)
  }

  return (
    <div className="app">
      <header className="header">
        <div className="header-top">
          <h1>マンダラチャート</h1>
          <ThemeSwitch />
        </div>
        <p className="lead">
          中央に目標、その周りに8つの要素、外側の各ブロックに要素ごとの行動を書き込みます。
        </p>
      </header>
      <TopGoal
        charts={charts}
        top={topPriorityChart(charts)}
        activeId={activeId}
        onOpen={(id) => {
          setNotice(null)
          openChart(id)
        }}
      />
      <ChartSwitcher
        charts={charts}
        activeId={activeId}
        onSwitch={(id) => {
          setNotice(null)
          openChart(id)
        }}
        onCreate={() => {
          setNotice(null)
          addChart(createEmptyChart(), '')
        }}
        onOpenTemplates={() => setTemplatesOpen(true)}
        onDuplicate={duplicateChart}
        onRename={renameChart}
        onPriorityChange={changePriority}
        onDelete={deleteChart}
      />
      {notice && (
        <p className="charts-notice" role="status">
          {notice}
        </p>
      )}
      <div className="toolbar">
        <BlockNavigator focusBlock={focusBlock} onSelect={setFocusBlock} />
        <HistoryButtons
          canUndo={canUndo(edits)}
          canRedo={canRedo(edits)}
          onUndo={() => dispatch({ type: 'undo' })}
          onRedo={() => dispatch({ type: 'redo' })}
        />
        {mode === 'edit' && (
        <ColorPalette
          current={currentColor}
          onPick={(color) => {
            if (selected) update(setColor(chart, selected.block, selected.cell, color))
          }}
        />
        )}
      </div>
      <ActionBar key={`actions-${activeId}`} chart={chart} name={activeMeta.name} fileTitle={fileTitle} showProgress={mode === 'progress'} onImport={importChart} />
      <GoogleTasksPanel key={`tasks-${activeId}`} chart={chart} />
      <ModeBar
        mode={mode}
        onModeChange={changeMode}
        total={chartProgress(chart)}
        onOpenDashboard={() => setDashboardOpen(true)}
        celebration={celebration}
        onCelebrationChange={changeCelebration}
        achieved={isGoalAchieved(chart)}
        onCelebrate={() => setCelebrating(true)}
        selectedProgress={selectedProgress}
        onPickProgress={(v) => {
          if (selected && selectedProgress !== null) changeProgress(selected.block, selected.cell, v)
        }}
      />
      <ProgressDialog
        open={dashboardOpen}
        chart={chart}
        onClose={() => setDashboardOpen(false)}
        onPickElement={(block) => {
          setDashboardOpen(false)
          changeMode('progress')
          setFocusBlock(block)
        }}
      />
      {celebrating && <CelebrationDialog chart={chart} onClose={() => setCelebrating(false)} />}
      <TemplateDialog open={templatesOpen} onClose={() => setTemplatesOpen(false)} onPick={applyTemplate} />
      <main>
        <MandalaGrid
          chart={chart}
          focusBlock={focusBlock}
          selected={selected}
          onSelect={setSelected}
          showProgress={mode === 'progress'}
          onProgress={changeProgress}
          onCellChange={(b, c, v) => update(setCell(chart, b, c, v), `cell:${resolveCell(b, c).join('-')}`)}
        />
      </main>
      <footer className="footer">
        <span className={saveFailed ? 'save-status is-error' : 'save-status'}>
          {saveFailed
            ? 'このブラウザでは自動保存できませんでした'
            : '入力内容はチャートごとにこのブラウザへ自動保存されます'}
        </span>
        <button type="button" className="clear-button" onClick={clearAll}>
          すべて消去
        </button>
      </footer>
    </div>
  )
}
