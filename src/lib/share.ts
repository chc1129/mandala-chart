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

export function isEmptyChart(chart: Chart): boolean {
  const empty = createEmptyChart()
  return JSON.stringify(chart) === JSON.stringify(empty)
}
