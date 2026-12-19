import { INDICES, cellRole, createEmptyChart, snapProgress, type Chart } from './chart.ts'

export const STORAGE_KEY = 'mandala-chart:v1'

function normalizeGrid(value: unknown): string[][] {
  return INDICES.map((b) =>
    INDICES.map((c) => {
      const v = Array.isArray(value) && Array.isArray(value[b]) ? value[b][c] : ''
      return typeof v === 'string' ? v : ''
    }),
  )
}

/**
 * 行動の進み具合。行動マス以外は 0。
 * 以前の版の達成のしるし（done: true / false）は 100 / 0 として読む。
 */
function normalizeProgress(progress: unknown, done: unknown): number[][] {
  return INDICES.map((b) =>
    INDICES.map((c) => {
      if (cellRole(b, c) !== 'action') return 0
      const v = Array.isArray(progress) && Array.isArray(progress[b]) ? progress[b][c] : undefined
      if (v !== undefined) return snapProgress(v)
      return Array.isArray(done) && Array.isArray(done[b]) && done[b][c] === true ? 100 : 0
    }),
  )
}

/** 保存データなど外部から来た値を、壊れていても安全な Chart に整える */
export function parseChart(json: string | null): Chart {
  if (!json) return createEmptyChart()
  try {
    const data = JSON.parse(json) as Partial<Chart> | null
    return { cells: normalizeGrid(data?.cells), colors: normalizeGrid(data?.colors), progress: normalizeProgress(data?.progress, (data as { done?: unknown } | null)?.done) }
  } catch {
    return createEmptyChart()
  }
}

export function serializeChart(chart: Chart): string {
  return JSON.stringify({ cells: chart.cells, colors: chart.colors, progress: chart.progress })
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
