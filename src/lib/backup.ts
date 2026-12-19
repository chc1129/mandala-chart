import type { Chart } from './chart.ts'
import { parseChart } from './storage.ts'

/** バックアップ JSON の形式名（他の JSON と区別するため） */
export const BACKUP_FORMAT = 'mandala-chart'
export const BACKUP_VERSION = 1

/** チャートをバックアップ用の JSON 文字列にする（人が読めるよう整形する） */
export function buildBackup(chart: Chart, now: Date = new Date(), name: string = ''): string {
  return (
    JSON.stringify(
      {
        format: BACKUP_FORMAT,
        version: BACKUP_VERSION,
        exportedAt: now.toISOString(),
        ...(name ? { name } : {}),
        cells: chart.cells,
        colors: chart.colors,
        progress: chart.progress,
      },
      null,
      2,
    ) + '\n'
  )
}

export type BackupResult = { ok: true; chart: Chart; /** チャートの名前（なければ ''） */ name: string } | { ok: false; error: string }

/**
 * バックアップ JSON を読み込む。
 * format が付いていない { cells, colors } だけの JSON（ブラウザの保存データと同じ形）も受け付ける。
 */
export function parseBackup(text: string): BackupResult {
  let data: unknown
  try {
    data = JSON.parse(text.replace(/^\uFEFF/, ''))
  } catch {
    return { ok: false, error: 'JSON として読み取れませんでした。' }
  }
  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    return { ok: false, error: 'マンダラチャートのバックアップではありません。' }
  }
  const obj = data as Record<string, unknown>
  if ('format' in obj && obj.format !== BACKUP_FORMAT) {
    return { ok: false, error: 'マンダラチャートのバックアップではありません。' }
  }
  if (typeof obj.version === 'number' && obj.version > BACKUP_VERSION) {
    return { ok: false, error: '新しい形式のバックアップです。アプリを最新にしてから読み込んでください。' }
  }
  if (!Array.isArray(obj.cells)) {
    return { ok: false, error: 'マンダラチャートのバックアップではありません。' }
  }
  return {
    ok: true,
    chart: parseChart(JSON.stringify({ cells: obj.cells, colors: obj.colors, progress: obj.progress, done: obj.done })),
    name: typeof obj.name === 'string' ? obj.name : '',
  }
}
