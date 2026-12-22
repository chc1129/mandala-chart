import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createEmptyChart, getCell, setCell } from './chart.ts'
import {
  ACTIVE_KEY,
  LIBRARY_KEY,
  UNTITLED,
  addChartEntry,
  chartKey,
  chartTitle,
  loadChartData,
  loadLibrary,
  neighborAfterRemove,
  removeChartEntry,
  renameChartEntry,
  saveActiveId,
  saveChartEntry,
  setChartPriority,
  topPriorityChart,
  type ChartMeta,
} from './library.ts'
import { STORAGE_KEY, serializeChart } from './storage.ts'

function memoryStorage() {
  const map = new Map<string, string>()
  return {
    map,
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
  }
}

test('以前の 1 チャートの保存データを 1 つ目のチャートとして取り込み、元のデータも残す', () => {
  const storage = memoryStorage()
  const legacy = setCell(createEmptyChart(), 4, 4, '健康になる')
  storage.setItem(STORAGE_KEY, serializeChart(legacy))
  const lib = loadLibrary(storage, 100)
  assert.equal(lib.charts.length, 1)
  assert.equal(lib.charts[0].goal, '健康になる')
  assert.equal(lib.activeId, lib.charts[0].id)
  assert.equal(getCell(loadChartData(lib.activeId, storage), 4, 4), '健康になる')
  assert.ok(storage.map.has(STORAGE_KEY))
  // 2 回目は同じ一覧を読む（取り込み直さない）
  assert.deepEqual(loadLibrary(storage).charts, lib.charts)
})

test('初めて開いたときは空のチャートが 1 つある', () => {
  const storage = memoryStorage()
  const lib = loadLibrary(storage)
  assert.equal(lib.charts.length, 1)
  assert.deepEqual(loadChartData(lib.activeId, storage), createEmptyChart())
})

test('追加・保存・名前変更・削除ができ、最後に開いたチャートを覚える', () => {
  const storage = memoryStorage()
  const first = loadLibrary(storage).activeId
  const added = addChartEntry(setCell(createEmptyChart(), 4, 4, '英語'), '', storage, 200)
  assert.ok(added.ok)
  assert.equal(added.charts.length, 2)
  saveActiveId(added.id, storage)
  assert.equal(loadLibrary(storage).activeId, added.id)

  const saved = saveChartEntry(added.id, setCell(createEmptyChart(), 4, 4, '英検2級'), storage, 300)
  assert.ok(saved.ok)
  const meta = saved.charts.find((c) => c.id === added.id)!
  assert.equal(meta.goal, '英検2級')
  assert.equal(meta.updatedAt, 300)
  assert.equal(chartTitle(meta), '英検2級')

  const renamed = renameChartEntry(added.id, '2027年の目標', storage)
  assert.equal(chartTitle(renamed.charts.find((c) => c.id === added.id)!), '2027年の目標')

  const before = renamed.charts
  const removed = removeChartEntry(added.id, storage)
  assert.deepEqual(removed.charts.map((c) => c.id), [first])
  assert.equal(storage.map.has(chartKey(added.id)), false)
  assert.equal(neighborAfterRemove(before, added.id, removed.charts), first)
  // 開いていたチャートが消えていたら先頭を開く
  assert.equal(loadLibrary(storage).activeId, first)
})

test('別のタブで追加されたチャートを、こちらの保存で消さない', () => {
  const storage = memoryStorage()
  const mine = loadLibrary(storage).activeId
  const other = addChartEntry(createEmptyChart(), '別タブ', storage).id
  const result = saveChartEntry(mine, setCell(createEmptyChart(), 4, 4, 'x'), storage)
  assert.deepEqual(result.charts.map((c) => c.id), [mine, other])
})

test('一覧から消されたチャートを保存すると一覧に戻る', () => {
  const storage = memoryStorage()
  const id = loadLibrary(storage).activeId
  storage.setItem(LIBRARY_KEY, JSON.stringify({ charts: [] }))
  const result = saveChartEntry(id, createEmptyChart(), storage)
  assert.deepEqual(result.charts.map((c) => c.id), [id])
})

test('壊れた一覧は作り直し、重複や不正な項目は飛ばす', () => {
  const storage = memoryStorage()
  storage.setItem(LIBRARY_KEY, 'broken')
  assert.equal(loadLibrary(storage).charts.length, 1)

  storage.setItem(LIBRARY_KEY, JSON.stringify({ charts: [{ id: 'a' }, { id: 'a' }, null, { name: 'x' }] }))
  storage.setItem(ACTIVE_KEY, 'missing')
  const lib = loadLibrary(storage)
  assert.deepEqual(lib.charts, [{ id: 'a', name: '', goal: '', updatedAt: 0, priority: 0 }])
  assert.equal(lib.activeId, 'a')
})

test('表示名は 名前 → 目標の 1 行目 → 無題 の順', () => {
  assert.equal(chartTitle({ name: ' 仕事 ', goal: '昇進' }), '仕事')
  assert.equal(chartTitle({ name: '', goal: '  昇進する\n2行目' }), '昇進する')
  assert.equal(chartTitle({ name: '', goal: '' }), UNTITLED)
})

test('保存できなくても例外を投げない', () => {
  const full = {
    getItem: () => null,
    setItem: () => {
      throw new Error('QuotaExceeded')
    },
    removeItem: () => {},
  }
  const lib = loadLibrary(full)
  assert.equal(lib.charts.length, 1)
  assert.equal(saveChartEntry(lib.activeId, createEmptyChart(), full).ok, false)
  assert.equal(addChartEntry(createEmptyChart(), '', full).ok, false)
})

test('優先度を保存でき、知らない値は未設定として読む', () => {
  const storage = memoryStorage()
  const first = loadLibrary(storage).activeId
  assert.equal(loadLibrary(storage).charts[0].priority, 0)
  setChartPriority(first, 3, storage)
  assert.equal(loadLibrary(storage).charts[0].priority, 3)
  setChartPriority(first, 99, storage)
  assert.equal(loadLibrary(storage).charts[0].priority, 0)
  storage.setItem(LIBRARY_KEY, JSON.stringify({ charts: [{ id: 'a', priority: '高' }] }))
  assert.equal(loadLibrary(storage).charts[0].priority, 0)
})

test('最優先の目標は 優先度の高さ → 最近の更新 の順で選び、未設定だけなら null', () => {
  const meta = (id: string, priority: number, updatedAt: number): ChartMeta => ({ id, name: '', goal: id, updatedAt, priority })
  assert.equal(topPriorityChart([]), null)
  assert.equal(topPriorityChart([meta('a', 0, 5)]), null)
  assert.equal(topPriorityChart([meta('a', 1, 9), meta('b', 2, 1), meta('c', 0, 10)])?.id, 'b')
  assert.equal(topPriorityChart([meta('a', 3, 1), meta('b', 3, 7), meta('c', 2, 9)])?.id, 'b')
})
