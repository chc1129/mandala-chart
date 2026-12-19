import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createEmptyChart, getCell, getColor, isDone, setCell, setColor, setDone } from './chart.ts'
import { STORAGE_KEY, loadChart, parseChart, saveChart, serializeChart } from './storage.ts'

function memoryStorage() {
  const map = new Map<string, string>()
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
  }
}

test('保存して読み込むと同じ内容に戻る', () => {
  let chart = createEmptyChart()
  chart = setCell(chart, 4, 4, '目標')
  chart = setColor(chart, 1, 1, '#fff4b8')
  const storage = memoryStorage()
  assert.equal(saveChart(chart, storage), true)
  const loaded = loadChart(storage)
  assert.equal(getCell(loaded, 4, 4), '目標')
  assert.equal(getColor(loaded, 1, 1), '#fff4b8')
})

test('壊れたデータや古い形式でも空のマスで補って読み込む', () => {
  assert.deepEqual(parseChart('not json'), createEmptyChart())
  assert.deepEqual(parseChart(null), createEmptyChart())
  const old = parseChart(JSON.stringify({ cells: [['a']] }))
  assert.equal(getCell(old, 0, 0), 'a')
  assert.equal(getCell(old, 8, 8), '')
  assert.equal(getColor(old, 0, 0), '')
})

test('保存に失敗しても例外を投げない', () => {
  const full = { setItem: () => { throw new Error('QuotaExceeded') } }
  assert.equal(saveChart(createEmptyChart(), full), false)
  assert.ok(serializeChart(createEmptyChart()).length > 0)
  assert.equal(STORAGE_KEY, 'mandala-chart:v1')
})

test('達成のしるしを保存して読み込める。以前の形式や行動マス以外の値は未達成として読む', () => {
  let chart = setCell(createEmptyChart(), 3, 0, '行動')
  chart = setDone(chart, 3, 0, true)
  const loaded = parseChart(serializeChart(chart))
  assert.equal(isDone(loaded, 3, 0), true)
  assert.deepEqual(loaded, chart)
  assert.deepEqual(parseChart(JSON.stringify({ cells: [] })).done, createEmptyChart().done)
  const done = createEmptyChart().done.map((row) => row.map(() => true))
  const odd = parseChart(JSON.stringify({ done }))
  assert.equal(odd.done[4][0], false)
  assert.equal(odd.done[0][4], false)
  assert.equal(odd.done[0][0], true)
})
