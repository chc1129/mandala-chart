/**
 * 複数のチャートをブラウザに保存するための一覧（ライブラリ）。
 *
 * - 一覧（名前・中心の目標・更新日時）は LIBRARY_KEY に 1 つの JSON で保存する。
 * - 各チャートの中身は chartKey(id) に別々に保存する（1 つ編集しても他を書き直さない）。
 * - 最後に開いていたチャートは ACTIVE_KEY に保存する（タブごとに違っても一覧を壊さないよう分けておく）。
 *
 * 一覧を変えるときは、毎回ストレージから読み直してから変える（別のタブで増やしたチャートを消さないため）。
 * 以前の 1 チャートだけの保存データ（STORAGE_KEY）は、初回に 1 つ目のチャートとして取り込む。
 * 古い保存データは消さずに残す（以前の版に戻しても内容が残るように）。
 */
import { CENTER, createEmptyChart, type Chart } from './chart.ts'
import { STORAGE_KEY, parseChart, serializeChart } from './storage.ts'

export const LIBRARY_KEY = 'mandala-chart:library:v1'
export const ACTIVE_KEY = 'mandala-chart:active'
export const chartKey = (id: string) => `mandala-chart:chart:${id}`

export type ChartMeta = {
  id: string
  /** 利用者が付けた名前（'' なら中心の目標を名前として表示する） */
  name: string
  /** 中心の目標（一覧に表示するための控え） */
  goal: string
  updatedAt: number
  /** 目標の優先度（PRIORITY_LEVELS のどれか。0 は未設定） */
  priority: number
}

/** 優先度の段階（大きいほど優先度が高い。0 は未設定） */
export const PRIORITY_LEVELS = [3, 2, 1, 0] as const

export const PRIORITY_LABELS: Record<number, string> = {
  3: '高',
  2: '中',
  1: '低',
  0: '未設定',
}

/** 外から来た値を優先度に直す（知らない値は未設定） */
export function snapPriority(value: unknown): number {
  return typeof value === 'number' && (PRIORITY_LEVELS as readonly number[]).includes(value) ? value : 0
}

/**
 * いちばん優先度が高いチャート。同じ優先度なら最近更新したものを選ぶ。
 * 優先度を設定したチャートがなければ null。
 */
export function topPriorityChart(charts: ChartMeta[]): ChartMeta | null {
  let best: ChartMeta | null = null
  for (const c of charts) {
    if (c.priority <= 0) continue
    if (!best || c.priority > best.priority || (c.priority === best.priority && c.updatedAt > best.updatedAt)) best = c
  }
  return best
}

export type LibraryStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

export const UNTITLED = '無題のチャート'

/** 一覧やファイル名に使う表示名 */
export function chartTitle(meta: Pick<ChartMeta, 'name' | 'goal'>): string {
  const name = meta.name.trim()
  if (name) return name
  const goal = meta.goal.trim().split('\n')[0].trim()
  return goal || UNTITLED
}

export function goalOf(chart: Chart): string {
  return chart.cells[CENTER][CENTER]
}

export function newChartId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 10)
}

function parseMetas(json: string | null): ChartMeta[] | null {
  if (!json) return null
  try {
    const data = JSON.parse(json) as { charts?: unknown } | null
    if (!Array.isArray(data?.charts)) return null
    const seen = new Set<string>()
    const metas: ChartMeta[] = []
    for (const m of data.charts as Partial<ChartMeta>[]) {
      if (!m || typeof m.id !== 'string' || !m.id || seen.has(m.id)) continue
      seen.add(m.id)
      metas.push({
        id: m.id,
        name: typeof m.name === 'string' ? m.name : '',
        goal: typeof m.goal === 'string' ? m.goal : '',
        updatedAt: typeof m.updatedAt === 'number' ? m.updatedAt : 0,
        priority: snapPriority(m.priority),
      })
    }
    return metas
  } catch {
    return null
  }
}

function writeMetas(metas: ChartMeta[], storage: LibraryStorage): boolean {
  try {
    storage.setItem(LIBRARY_KEY, JSON.stringify({ charts: metas }))
    return true
  } catch {
    return false
  }
}

function safeGet(storage: LibraryStorage, key: string): string | null {
  try {
    return storage.getItem(key)
  } catch {
    return null
  }
}

/** 保存されている一覧をそのまま読む（別のタブでの変更を反映するため。無いときは []） */
export function readCharts(storage: LibraryStorage = localStorage): ChartMeta[] {
  return parseMetas(safeGet(storage, LIBRARY_KEY)) ?? []
}

/**
 * 一覧を読み込む。一覧がまだない（初めて開いた・以前の版から更新した）ときは作る。
 * 必ず 1 つ以上のチャートがある一覧を返す。
 */
export function loadLibrary(
  storage: LibraryStorage = localStorage,
  now: number = Date.now(),
): { charts: ChartMeta[]; activeId: string } {
  let charts = parseMetas(safeGet(storage, LIBRARY_KEY))
  if (!charts || charts.length === 0) {
    // 以前の 1 チャートだけの保存データを 1 つ目のチャートとして取り込む
    const legacy = parseChart(safeGet(storage, STORAGE_KEY))
    const id = newChartId()
    saveChartData(id, legacy, storage)
    charts = [{ id, name: '', goal: goalOf(legacy), updatedAt: now, priority: 0 }]
    writeMetas(charts, storage)
  }
  const saved = safeGet(storage, ACTIVE_KEY)
  const activeId = charts.some((c) => c.id === saved) ? (saved as string) : charts[0].id
  return { charts, activeId }
}

/** ストレージの最新の一覧を読み直して fn で変え、保存する。変えたあとの一覧を返す */
export function updateLibrary(
  fn: (charts: ChartMeta[]) => ChartMeta[],
  storage: LibraryStorage = localStorage,
): { charts: ChartMeta[]; ok: boolean } {
  const charts = fn(parseMetas(safeGet(storage, LIBRARY_KEY)) ?? [])
  return { charts, ok: writeMetas(charts, storage) }
}

export function loadChartData(id: string, storage: LibraryStorage = localStorage): Chart {
  const json = safeGet(storage, chartKey(id))
  return json ? parseChart(json) : createEmptyChart()
}

export function saveChartData(id: string, chart: Chart, storage: LibraryStorage = localStorage): boolean {
  try {
    storage.setItem(chartKey(id), serializeChart(chart))
    return true
  } catch {
    return false
  }
}

export function saveActiveId(id: string, storage: LibraryStorage = localStorage): void {
  try {
    storage.setItem(ACTIVE_KEY, id)
  } catch {
    // 開いていたチャートを覚えられなくても編集には困らない
  }
}

/** チャートの中身を保存し、一覧の目標・更新日時も更新する */
export function saveChartEntry(
  id: string,
  chart: Chart,
  storage: LibraryStorage = localStorage,
  now: number = Date.now(),
): { charts: ChartMeta[]; ok: boolean } {
  const saved = saveChartData(id, chart, storage)
  const goal = goalOf(chart)
  const result = updateLibrary(
    (charts) =>
      charts.some((c) => c.id === id)
        ? charts.map((c) => (c.id === id ? { ...c, goal, updatedAt: now } : c))
        : // 別のタブで一覧から消されていたら、編集中の内容を失わないよう一覧に戻す
          [...charts, { id, name: '', goal, updatedAt: now, priority: 0 }],
    storage,
  )
  return { charts: result.charts, ok: saved && result.ok }
}

/** 新しいチャートを一覧の最後に追加して保存する */
export function addChartEntry(
  chart: Chart,
  name: string,
  storage: LibraryStorage = localStorage,
  now: number = Date.now(),
): { id: string; charts: ChartMeta[]; ok: boolean } {
  const id = newChartId()
  const saved = saveChartData(id, chart, storage)
  const result = updateLibrary((charts) => [...charts, { id, name, goal: goalOf(chart), updatedAt: now, priority: 0 }], storage)
  return { id, charts: result.charts, ok: saved && result.ok }
}

export function renameChartEntry(
  id: string,
  name: string,
  storage: LibraryStorage = localStorage,
): { charts: ChartMeta[]; ok: boolean } {
  return updateLibrary((charts) => charts.map((c) => (c.id === id ? { ...c, name } : c)), storage)
}

/** チャート（の目標）の優先度を変える */
export function setChartPriority(
  id: string,
  priority: number,
  storage: LibraryStorage = localStorage,
): { charts: ChartMeta[]; ok: boolean } {
  const p = snapPriority(priority)
  return updateLibrary((charts) => charts.map((c) => (c.id === id ? { ...c, priority: p } : c)), storage)
}

/** チャートを一覧と保存データから消す */
export function removeChartEntry(id: string, storage: LibraryStorage = localStorage): { charts: ChartMeta[]; ok: boolean } {
  const result = updateLibrary((charts) => charts.filter((c) => c.id !== id), storage)
  try {
    storage.removeItem(chartKey(id))
  } catch {
    // 中身が残っても一覧から消えていれば表示されない
  }
  return result
}

/** 消したチャートの代わりに開くチャート（同じ位置か、最後のチャート） */
export function neighborAfterRemove(before: ChartMeta[], removedId: string, after: ChartMeta[]): string | null {
  if (after.length === 0) return null
  const index = before.findIndex((c) => c.id === removedId)
  return after[Math.min(Math.max(index, 0), after.length - 1)].id
}
