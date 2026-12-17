/**
 * Google ToDo リスト（Google Tasks API）への送信。
 *
 * サーバーを持たない静的サイトなので、Google Identity Services のトークンモデルで
 * ブラウザから直接アクセストークンを取り、Tasks API を呼ぶ。トークンはメモリにだけ持つ。
 */
import type { TaskPlan } from './todo.ts'

export const TASKS_SCOPE = 'https://www.googleapis.com/auth/tasks'
const API = 'https://tasks.googleapis.com/tasks/v1'
const GIS_SRC = 'https://accounts.google.com/gsi/client'

/** ビルド時に VITE_GOOGLE_CLIENT_ID で渡す OAuth クライアント ID（未設定なら空） */
export const GOOGLE_CLIENT_ID: string = import.meta.env?.VITE_GOOGLE_CLIENT_ID ?? ''

type TokenResponse = { access_token?: string; expires_in?: number; error?: string; error_description?: string }
type TokenClient = { requestAccessToken: (opts?: { prompt?: string }) => void }
type GoogleOAuth2 = {
  initTokenClient: (config: {
    client_id: string
    scope: string
    callback: (res: TokenResponse) => void
    error_callback?: (err: { type?: string; message?: string }) => void
  }) => TokenClient
  revoke?: (token: string, done?: () => void) => void
}
declare global {
  interface Window {
    google?: { accounts?: { oauth2?: GoogleOAuth2 } }
  }
}

let gisPromise: Promise<GoogleOAuth2> | null = null

function loadGis(): Promise<GoogleOAuth2> {
  const ready = window.google?.accounts?.oauth2
  if (ready) return Promise.resolve(ready)
  gisPromise ??= new Promise<GoogleOAuth2>((resolve, reject) => {
    const s = document.createElement('script')
    s.src = GIS_SRC
    s.async = true
    s.onload = () => {
      const oauth2 = window.google?.accounts?.oauth2
      if (oauth2) resolve(oauth2)
      else reject(new Error('Google のログイン機能を読み込めませんでした'))
    }
    s.onerror = () => {
      gisPromise = null
      reject(new Error('Google のログイン機能を読み込めませんでした'))
    }
    document.head.appendChild(s)
  })
  return gisPromise
}

let cached: { token: string; expiresAt: number } | null = null

/** Google にログインして ToDo リストへのアクセスを許可してもらい、アクセストークンを返す */
export async function getAccessToken(clientId: string = GOOGLE_CLIENT_ID): Promise<string> {
  if (!clientId) throw new Error('Google 連携が設定されていません')
  if (cached && cached.expiresAt > Date.now() + 60_000) return cached.token
  const oauth2 = await loadGis()
  return new Promise<string>((resolve, reject) => {
    const client = oauth2.initTokenClient({
      client_id: clientId,
      scope: TASKS_SCOPE,
      callback: (res) => {
        if (res.error || !res.access_token) {
          reject(new Error(res.error === 'access_denied' ? 'Google へのアクセスが許可されませんでした' : 'Google にログインできませんでした'))
          return
        }
        cached = { token: res.access_token, expiresAt: Date.now() + (res.expires_in ?? 3600) * 1000 }
        resolve(res.access_token)
      },
      error_callback: (err) => {
        reject(new Error(err.type === 'popup_closed' ? 'ログインがキャンセルされました' : 'Google にログインできませんでした'))
      },
    })
    client.requestAccessToken({ prompt: '' })
  })
}

export function forgetAccessToken() {
  const token = cached?.token
  cached = null
  if (token) window.google?.accounts?.oauth2?.revoke?.(token)
}

type Fetch = typeof fetch

async function call<T>(fetchImpl: Fetch, token: string, method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetchImpl(`${API}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  })
  if (!res.ok) {
    if (res.status === 401) cached = null
    throw new Error(`Google ToDo リストへの送信に失敗しました（${res.status}）`)
  }
  return (await res.json()) as T
}

type TaskList = { id: string; title: string }
type Task = { id: string }

/** 同じ名前のリストがあればそれを使い、なければ作る */
export async function findOrCreateList(token: string, title: string, fetchImpl: Fetch = fetch): Promise<TaskList> {
  let pageToken = ''
  do {
    const q = `?maxResults=100${pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : ''}`
    const page = await call<{ items?: TaskList[]; nextPageToken?: string }>(fetchImpl, token, 'GET', `/users/@me/lists${q}`)
    const found = page.items?.find((l) => l.title === title)
    if (found) return found
    pageToken = page.nextPageToken ?? ''
  } while (pageToken)
  return call<TaskList>(fetchImpl, token, 'POST', '/users/@me/lists', { title })
}

/**
 * タスクを送る。チャートと同じ並び順になるよう、直前のタスクを previous に指定して末尾に足していく。
 * onProgress には送り終えた件数を渡す。
 */
export async function sendTasks(
  token: string,
  listTitle: string,
  plan: TaskPlan[],
  options: { fetchImpl?: Fetch; onProgress?: (done: number) => void } = {},
): Promise<{ list: TaskList; sent: number }> {
  const fetchImpl = options.fetchImpl ?? fetch
  const list = await findOrCreateList(token, listTitle, fetchImpl)
  const base = `/lists/${encodeURIComponent(list.id)}/tasks`
  let sent = 0
  let previous = ''
  for (const item of plan) {
    const q = previous ? `?previous=${encodeURIComponent(previous)}` : ''
    const parent = await call<Task>(fetchImpl, token, 'POST', `${base}${q}`, { title: item.title })
    options.onProgress?.(++sent)
    previous = parent.id
    let prevChild = ''
    for (const child of item.children) {
      const cq = `?parent=${encodeURIComponent(parent.id)}${prevChild ? `&previous=${encodeURIComponent(prevChild)}` : ''}`
      const task = await call<Task>(fetchImpl, token, 'POST', `${base}${cq}`, { title: child })
      options.onProgress?.(++sent)
      prevChild = task.id
    }
  }
  return { list, sent }
}
