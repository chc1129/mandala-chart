import { useRef, useState } from 'react'
import type { Chart } from '../lib/chart'
import { parseBackup } from '../lib/backup'
import { exportJson, exportPdf, exportPng } from '../lib/export'
import { buildShareUrl } from '../lib/share'

type Props = {
  chart: Chart
  /** 利用者が付けたチャート名（JSON に入れる） */
  name: string
  /** ファイル名に入れる名前（'' なら日付だけ） */
  fileTitle: string
  /** 進捗モードなら、画像・PDF に進み具合も描く */
  showProgress: boolean
  /** 読み込んだチャートを開く。今のチャートに入れたか、新しいチャートとして追加したか */
  onImport: (chart: Chart, name: string) => 'replaced' | 'added'
}

type Status = { kind: 'info' | 'error'; text: string } | null

/** 画像・PDF・JSON の書き出し、JSON の読み込みと共有リンク */
export function ActionBar({ chart, name, fileTitle, showProgress, onImport }: Props) {
  const fileInput = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState<Status>(null)
  const [shareUrl, setShareUrl] = useState<string | null>(null)

  async function run(action: () => Promise<void>) {
    setBusy(true)
    setStatus(null)
    try {
      await action()
    } catch (e) {
      setStatus({ kind: 'error', text: e instanceof Error ? e.message : '失敗しました' })
    } finally {
      setBusy(false)
    }
  }

  async function share() {
    const base = location.origin + location.pathname
    const url = await buildShareUrl(chart, base)
    setShareUrl(url)
    try {
      await navigator.clipboard.writeText(url)
      setStatus({ kind: 'info', text: '共有リンクをコピーしました' })
    } catch {
      setStatus({ kind: 'info', text: '下のリンクをコピーして共有してください' })
    }
  }

  async function importJson(file: File) {
    const result = parseBackup(await file.text())
    if (!result.ok) throw new Error(result.error)
    const how = onImport(result.chart, result.name)
    // 新しいチャートとして追加したときは、このバーが作り直されるので文言はチャート側で出す
    if (how === 'replaced') setStatus({ kind: 'info', text: `${file.name} を読み込みました` })
  }

  async function saveJson() {
    exportJson(chart, name, fileTitle)
  }

  return (
    <div className="actions">
      <div className="action-buttons">
        <button type="button" disabled={busy} onClick={() => run(() => exportPng(chart, fileTitle, { showProgress }))}>
          画像で保存
        </button>
        <button type="button" disabled={busy} onClick={() => run(() => exportPdf(chart, fileTitle, { showProgress }))}>
          PDFで保存
        </button>
        <button type="button" disabled={busy} onClick={() => run(share)}>
          共有リンクをコピー
        </button>
        <button type="button" disabled={busy} onClick={() => run(saveJson)}>
          JSONで保存
        </button>
        <button type="button" disabled={busy} onClick={() => fileInput.current?.click()}>
          JSONを読み込む
        </button>
        <input
          ref={fileInput}
          type="file"
          accept=".json,application/json"
          hidden
          onChange={(e) => {
            const file = e.currentTarget.files?.[0]
            // 同じファイルを続けて選んでも change が起きるよう空にしておく
            e.currentTarget.value = ''
            if (file) void run(() => importJson(file))
          }}
        />
      </div>
      {status && (
        <p className={status.kind === 'error' ? 'action-status is-error' : 'action-status'} role="status">
          {status.text}
        </p>
      )}
      {shareUrl && (
        <input
          className="share-url"
          readOnly
          value={shareUrl}
          aria-label="共有リンク"
          onFocus={(e) => e.currentTarget.select()}
        />
      )}
    </div>
  )
}
