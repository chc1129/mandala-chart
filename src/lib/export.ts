import type { Chart } from './chart.ts'
import { buildBackup } from './backup.ts'
import { renderChart, type RenderOptions } from './render.ts'

/** ファイル名に使えない文字を除いたチャート名（長すぎるときは切る） */
export function fileSafeName(name: string): string {
  return Array.from(
    name
      // oxlint-disable-next-line no-control-regex -- 改行などの制御文字もファイル名から除く
      .replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .replace(/^\.+/, ''),
  )
    .slice(0, 40)
    .join('')
    .trim()
}

function fileBase(name = ''): string {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  const safe = fileSafeName(name)
  return `mandala-chart-${safe ? `${safe}-` : ''}${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`
}

function download(href: string, filename: string) {
  const a = document.createElement('a')
  a.href = href
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
}

export async function exportPng(chart: Chart, name = '', options: RenderOptions = {}): Promise<void> {
  const canvas = renderChart(chart, 1800, options)
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!blob) throw new Error('画像を作成できませんでした')
  const url = URL.createObjectURL(blob)
  download(url, `${fileBase(name)}.png`)
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

export async function exportPdf(chart: Chart, name = '', options: RenderOptions = {}): Promise<void> {
  // jsPDF は大きいので、使うときだけ読み込む
  const { jsPDF } = await import('jspdf')
  const canvas = renderChart(chart, 2400, options)
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
  const pageW = pdf.internal.pageSize.getWidth()
  const side = pageW - 20
  pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 10, 20, side, side)
  pdf.save(`${fileBase(name)}.pdf`)
}

/** 入力内容・色・チャート名を JSON ファイルに書き出す（バックアップ用。「JSONを読み込む」で戻せる） */
export function exportJson(chart: Chart, name = '', fileTitle = name): void {
  const blob = new Blob([buildBackup(chart, new Date(), name)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  download(url, `${fileBase(fileTitle)}.json`)
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
