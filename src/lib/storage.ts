import { INDICES, cellRole, createEmptyChart, type Chart } from './chart.ts'

export const STORAGE_KEY = 'mandala-chart:v1'

function normalizeGrid(value: unknown): string[][] {
  return INDICES.map((b) =>
    INDICES.map((c) => {
      const v = Array.isArray(value) && Array.isArray(value[b]) ? value[b][c] : ''
      return typeof v === 'string' ? v : ''
    }),
  )
}

/** 達成のしるし。行動マス以外や、達成の記録がない以前のデータは false */
function normalizeDone(value: unknown): boolean[][] {
  return INDICES.map((b) =>
    INDICES.map((c) => {
      if (cellRole(b, c) !== 'action') return false
      return Array.isArray(value) && Array.isArray(value[b]) ? value[b][c] === true : false
    }),
  )
}

/** 保存データなど外部から来た値を、壊れていても安全な Chart に整える */
export function parseChart(json: string | null): Chart {
  if (!json) return createEmptyChart()
  try {
    const data = JSON.parse(json) as Partial<Chart> | null
    return { cells: normalizeGrid(data?.cells), colors: normalizeGrid(data?.colors), done: normalizeDone(data?.done) }
  } catch {
    return createEmptyChart()
  }
}

export function serializeChart(chart: Chart): string {
  return JSON.stringify({ cells: chart.cells, colors: chart.colors, done: chart.done })
}

export function loadChart(storage: Pick<Storage, 'getItem'> = localStorage): Chart {
  try {
    return parseChart(storage.getItem(STORAGE_KEY))
  } catch {
    return createEmptyChart()
  }
}

export function saveChart(chart: Chart, storage: Pick<Storage, 'setItem'> = localStorage): boolean {
  try {
    storage.setItem(STORAGE_KEY, serializeChart(chart))
    return true
  } catch {
    return false
  }
}
