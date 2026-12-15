import { useEffect, useState } from 'react'
import type { Chart } from '../lib/chart'
import { exportPdf, exportPng } from '../lib/export'
import { blueskyIntentUrl, buildShareUrl, buildSocialShareUrl, facebookShareUrl, xIntentUrl } from '../lib/share'

type Props = { chart: Chart }

type Status = { kind: 'info' | 'error'; text: string } | null

/** 画像・PDF の書き出し、共有リンク、X・Bluesky・Facebook への投稿 */
export function ActionBar({ chart }: Props) {
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState<Status>(null)
  const [shareUrl, setShareUrl] = useState<string | null>(null)
  // SNS 投稿用リンクは先に作っておく（クリック後に非同期処理を挟むとポップアップがブロックされるため）
  const [socialUrl, setSocialUrl] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    buildSocialShareUrl(chart, location.origin + location.pathname).then(
      (url) => {
        if (!cancelled) setSocialUrl(url)
      },
      () => {
        if (!cancelled) setSocialUrl(null)
      },
    )
    return () => {
      cancelled = true
    }
  }, [chart])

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

  return (
    <div className="actions">
      <div className="action-buttons">
        <button type="button" disabled={busy} onClick={() => run(() => exportPng(chart))}>
          画像で保存
        </button>
        <button type="button" disabled={busy} onClick={() => run(() => exportPdf(chart))}>
          PDFで保存
        </button>
        <button type="button" disabled={busy} onClick={() => run(share)}>
          共有リンクをコピー
        </button>
        <SnsLink label="Xでポスト" href={socialUrl && xIntentUrl(socialUrl)} />
        <SnsLink label="Blueskyでポスト" href={socialUrl && blueskyIntentUrl(socialUrl)} />
        <SnsLink label="Facebookでシェア" href={socialUrl && facebookShareUrl(socialUrl)} />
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

function SnsLink({ label, href }: { label: string; href: string | null }) {
  if (!href) {
    return (
      <button type="button" disabled>
        {label}
      </button>
    )
  }
  return (
    <a className="sns-link" href={href} target="_blank" rel="noopener noreferrer">
      {label}
    </a>
  )
}
