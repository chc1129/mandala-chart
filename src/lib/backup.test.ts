import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createEmptyChart, getCell, getColor, getProgress, setCell, setColor, setProgress } from './chart.ts'
import { BACKUP_FORMAT, buildBackup, parseBackup } from './backup.ts'
import { serializeChart } from './storage.ts'

test('バックアップを書き出して読み込むと同じ内容に戻る', () => {
  let chart = createEmptyChart()
  chart = setCell(chart, 4, 4, '目標')
  chart = setCell(chart, 0, 0, '行動\n2行目')
  chart = setColor(chart, 2, 3, '#d9f2d0')
  chart = setProgress(chart, 0, 0, 75)
  const json = buildBackup(chart, new Date('2026-12-18T00:00:00Z'))
  const data = JSON.parse(json)
  assert.equal(data.format, BACKUP_FORMAT)
  assert.equal(data.version, 1)
  assert.equal(data.exportedAt, '2026-12-18T00:00:00.000Z')
  const result = parseBackup(json)
  assert.ok(result.ok)
  assert.deepEqual(result.chart, chart)
  assert.equal(getCell(result.chart, 0, 0), '行動\n2行目')
  assert.equal(getColor(result.chart, 2, 3), '#d9f2d0')
  assert.equal(getProgress(result.chart, 0, 0), 75)
})

test('format の無い保存データ形式や BOM 付きも読み込める', () => {
  const chart = setCell(createEmptyChart(), 4, 4, '目標')
  const plain = parseBackup(serializeChart(chart))
  assert.ok(plain.ok && getCell(plain.chart, 4, 4) === '目標')
  const bom = parseBackup('\uFEFF' + buildBackup(chart))
  assert.ok(bom.ok && getCell(bom.chart, 4, 4) === '目標')
})

test('欠けたマスは空で補う', () => {
  const result = parseBackup(JSON.stringify({ format: BACKUP_FORMAT, version: 1, cells: [['a']] }))
  assert.ok(result.ok)
  assert.equal(getCell(result.chart, 0, 0), 'a')
  assert.equal(getCell(result.chart, 8, 8), '')
  assert.equal(getColor(result.chart, 0, 0), '')
})

test('関係ない JSON や壊れたファイルは読み込まない', () => {
  for (const text of ['not json', '[]', 'null', '{"name":"x"}', '{"format":"other","cells":[]}']) {
    const result = parseBackup(text)
    assert.equal(result.ok, false, text)
  }
  const newer = parseBackup(JSON.stringify({ format: BACKUP_FORMAT, version: 99, cells: [] }))
  assert.ok(!newer.ok && newer.error.includes('新しい形式'))
})

test('チャートの名前もバックアップに入り、読み込める', () => {
  const chart = setCell(createEmptyChart(), 4, 4, '目標')
  const named = parseBackup(buildBackup(chart, new Date(), '2027年の目標'))
  assert.ok(named.ok && named.name === '2027年の目標')
  const unnamed = parseBackup(buildBackup(chart))
  assert.ok(unnamed.ok && unnamed.name === '')
  assert.equal('name' in JSON.parse(buildBackup(chart)), false)
})
