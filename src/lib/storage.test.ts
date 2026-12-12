import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createEmptyChart, getCell, getColor, setCell, setColor } from './chart.ts'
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
