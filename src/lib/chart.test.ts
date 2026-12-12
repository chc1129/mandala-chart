import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cellRole, createEmptyChart, getCell, placeholderFor, setCell } from './chart.ts'

test('中央ブロックの要素は外側ブロックの中央マスに連動する', () => {
  let chart = createEmptyChart()
  chart = setCell(chart, 4, 0, '体づくり')
  assert.equal(getCell(chart, 0, 4), '体づくり')

  chart = setCell(chart, 8, 4, 'メンタル')
  assert.equal(getCell(chart, 4, 8), 'メンタル')
})

test('行動マスは独立している', () => {
  let chart = createEmptyChart()
  chart = setCell(chart, 2, 1, '毎朝走る')
  assert.equal(getCell(chart, 2, 1), '毎朝走る')
  assert.equal(getCell(chart, 1, 2), '')
})

test('setCell は元のチャートを変更しない', () => {
  const chart = createEmptyChart()
  setCell(chart, 4, 4, '目標')
  assert.equal(getCell(chart, 4, 4), '')
})

test('マスの役割とプレースホルダー', () => {
  assert.equal(cellRole(4, 4), 'goal')
  assert.equal(cellRole(4, 3), 'element')
  assert.equal(cellRole(3, 4), 'element')
  assert.equal(cellRole(0, 0), 'action')
  assert.equal(placeholderFor(4, 5), '要素5')
  assert.equal(placeholderFor(5, 4), '要素5')
  assert.equal(placeholderFor(4, 0), '要素1')
  assert.equal(placeholderFor(8, 4), '要素8')
})
