import { createEmptyChart, type Chart } from './chart.ts'
import { parseChart, serializeChart } from './storage.ts'

/** 共有リンクの URL ハッシュに付ける接頭辞（形式を変えたときに区別するため） */
export const SHARE_PREFIX = 'c1.'

function toBase64Url(bytes: Uint8Array): string {
  let bin = ''
  for (const b of bytes) bin += String.fromCharCode(b)
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromBase64Url(s: string): Uint8Array {
  const b64 = s.replace(/-/g, '+').replace(/_/g, '/')
  const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4))
  return Uint8Array.from(bin, (c) => c.charCodeAt(0))
}

async function transform(bytes: Uint8Array, stream: CompressionStream | DecompressionStream) {
  const out = new Blob([bytes as BlobPart]).stream().pipeThrough(stream)
  return new Uint8Array(await new Response(out).arrayBuffer())
}

/** チャートを URL に入れられる短い文字列にする（deflate 圧縮 + base64url） */
export async function encodeChart(chart: Chart): Promise<string> {
  const bytes = new TextEncoder().encode(serializeChart(chart))
  const compressed = await transform(bytes, new CompressionStream('deflate-raw'))
  return SHARE_PREFIX + toBase64Url(compressed)
}

/** encodeChart の逆。読めない値なら null */
export async function decodeChart(token: string): Promise<Chart | null> {
  if (!token.startsWith(SHARE_PREFIX)) return null
  try {
    const bytes = await transform(fromBase64Url(token.slice(SHARE_PREFIX.length)), new DecompressionStream('deflate-raw'))
    return parseChart(new TextDecoder().decode(bytes))
  } catch {
    return null
  }
}

export async function buildShareUrl(chart: Chart, base: string): Promise<string> {
  const url = new URL(base)
  url.hash = await encodeChart(chart)
  return url.toString()
}

/** SNS 投稿用リンクでチャートを入れるクエリパラメータ名 */
export const SHARE_QUERY = 'c'

/**
 * SNS 投稿用の共有 URL。SNS 側で # 以降が落とされることがあるため、
 * チャートは ?c= に入れる（公開投稿なのでサーバーに届いても問題ない）
 */
export async function buildSocialShareUrl(chart: Chart, base: string): Promise<string> {
  const url = new URL(base)
  url.hash = ''
  url.searchParams.set(SHARE_QUERY, await encodeChart(chart))
  return url.toString()
}

/** 現在の URL から共有トークンを取り出す（# と ?c= の両方に対応） */
export function readShareToken(href: string): string | null {
  const url = new URL(href)
  const hash = url.hash.slice(1)
  if (hash) return hash
  return url.searchParams.get(SHARE_QUERY)
}

/** 共有トークンを取り除いた URL（パス + 残りのクエリ） */
export function stripShareToken(href: string): string {
  const url = new URL(href)
  url.hash = ''
  url.searchParams.delete(SHARE_QUERY)
  return url.pathname + url.search
}

export const SHARE_TEXT = 'マンダラチャートを作りました'

/** X（旧 Twitter）の投稿画面を開く URL */
export function xIntentUrl(shareUrl: string, text = SHARE_TEXT): string {
  const url = new URL('https://x.com/intent/post')
  url.searchParams.set('text', text)
  url.searchParams.set('url', shareUrl)
  return url.toString()
}

/** Bluesky の投稿画面を開く URL（本文にリンクを含める） */
export function blueskyIntentUrl(shareUrl: string, text = SHARE_TEXT): string {
  const url = new URL('https://bsky.app/intent/compose')
  url.searchParams.set('text', `${text}\n${shareUrl}`)
  return url.toString()
}

/** Facebook のシェア画面を開く URL */
export function facebookShareUrl(shareUrl: string): string {
  const url = new URL('https://www.facebook.com/sharer/sharer.php')
  url.searchParams.set('u', shareUrl)
  return url.toString()
}

export function isEmptyChart(chart: Chart): boolean {
  const empty = createEmptyChart()
  return JSON.stringify(chart) === JSON.stringify(empty)
}
