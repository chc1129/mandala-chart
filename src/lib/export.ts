import type { Chart } from './chart.ts'
import { buildBackup } from './backup.ts'
import { renderChart } from './render.ts'

function fileBase(): string {
  const d = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return `mandala-chart-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`
}

function download(href: string, filename: string) {
  const a = document.createElement('a')
  a.href = href
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
}

export async function exportPng(chart: Chart): Promise<void> {
  const canvas = renderChart(chart)
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!blob) throw new Error('画像を作成できませんでした')
  const url = URL.createObjectURL(blob)
  download(url, `${fileBase()}.png`)
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

export async function exportPdf(chart: Chart): Promise<void> {
  // jsPDF は大きいので、使うときだけ読み込む
  const { jsPDF } = await import('jspdf')
  const canvas = renderChart(chart, 2400)
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
  const pageW = pdf.internal.pageSize.getWidth()
  const side = pageW - 20
  pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 10, 20, side, side)
  pdf.save(`${fileBase()}.pdf`)
}

/** 入力内容と色を JSON ファイルに書き出す（バックアップ用。「JSONを読み込む」で戻せる） */
export function exportJson(chart: Chart): void {
  const blob = new Blob([buildBackup(chart)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  download(url, `${fileBase()}.json`)
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
