import assert from 'node:assert/strict'
import { test } from 'node:test'
import { findOrCreateList, sendTasks } from './googleTasks.ts'

type Call = { method: string; url: string; body: unknown; auth: string | null }

function fakeFetch(lists: { id: string; title: string }[][]) {
  const calls: Call[] = []
  let n = 0
  let page = 0
  const impl = (async (url: string, init: RequestInit) => {
    const headers = init.headers as Record<string, string>
    const body = init.body ? JSON.parse(init.body as string) : undefined
    calls.push({ method: init.method ?? 'GET', url, body, auth: headers.Authorization ?? null })
    let json: unknown
    if (url.includes('/users/@me/lists') && init.method === 'GET') {
      const items = lists[page] ?? []
      page += 1
      json = { items, nextPageToken: page < lists.length ? `p${page}` : undefined }
    } else if (url.endsWith('/users/@me/lists')) {
      json = { id: 'new-list', title: body.title }
    } else {
      n += 1
      json = { id: `t${n}` }
    }
    return new Response(JSON.stringify(json), { status: 200 })
  }) as unknown as typeof fetch
  return { calls, impl }
}

test('同じ名前のリストがあれば使い、なければ作る', async () => {
  const a = fakeFetch([[{ id: 'x', title: '別' }], [{ id: 'L', title: 'マンダラ' }]])
  assert.deepEqual(await findOrCreateList('tok', 'マンダラ', a.impl), { id: 'L', title: 'マンダラ' })
  assert.match(a.calls[1].url, /pageToken=p1/)
  const b = fakeFetch([[]])
  assert.deepEqual(await findOrCreateList('tok', 'マンダラ', b.impl), { id: 'new-list', title: 'マンダラ' })
  assert.equal(b.calls[1].method, 'POST')
})

test('親タスクとサブタスクをチャートの順に送る', async () => {
  const f = fakeFetch([[{ id: 'L', title: 'M' }]])
  const progress: number[] = []
  const result = await sendTasks('tok', 'M', [
    { title: '健康', children: ['走る', '寝る'] },
    { title: '仕事', children: [] },
  ], { fetchImpl: f.impl, onProgress: (d) => progress.push(d) })
  assert.equal(result.sent, 4)
  assert.deepEqual(progress, [1, 2, 3, 4])
  const posts = f.calls.slice(1)
  assert.ok(posts.every((c) => c.method === 'POST' && c.auth === 'Bearer tok'))
  assert.deepEqual(posts.map((c) => (c.body as { title: string }).title), ['健康', '走る', '寝る', '仕事'])
  assert.match(posts[0].url, /\/lists\/L\/tasks$/)
  assert.match(posts[1].url, /\?parent=t1$/)
  assert.match(posts[2].url, /\?parent=t1&previous=t2$/)
  assert.match(posts[3].url, /\?previous=t1$/)
})

test('API がエラーを返したら日本語のエラーにする', async () => {
  const impl = (async () => new Response('{}', { status: 403 })) as unknown as typeof fetch
  await assert.rejects(sendTasks('tok', 'M', [{ title: 'a', children: [] }], { fetchImpl: impl }), /失敗しました（403）/)
})
