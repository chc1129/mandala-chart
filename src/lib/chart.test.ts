import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  cellRole,
  createEmptyChart,
  fromRowCol,
  getCell,
  getColor,
  neighborCell,
  placeholderFor,
  setCell,
  setColor,
  toRowCol,
} from './chart.ts'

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

test('連動するマスは背景色も共有する', () => {
  let chart = createEmptyChart()
  chart = setColor(chart, 4, 2, '#ffd6d6')
  assert.equal(getColor(chart, 2, 4), '#ffd6d6')
  chart = setColor(chart, 0, 0, '#d9f2d0')
  assert.equal(getColor(chart, 0, 0), '#d9f2d0')
  assert.equal(getColor(chart, 4, 0), '')
})

test('となりのマス: ブロックの中とブロックをまたぐ移動', () => {
  assert.deepEqual(neighborCell(0, 0, 'right'), [0, 1])
  assert.deepEqual(neighborCell(0, 2, 'right'), [1, 0])
  assert.deepEqual(neighborCell(0, 6, 'down'), [3, 0])
  assert.deepEqual(neighborCell(4, 4, 'up'), [4, 1])
  assert.deepEqual(neighborCell(4, 3, 'left'), [3, 5])
  assert.deepEqual(neighborCell(8, 8, 'up'), [8, 5])
})

test('となりのマス: チャートの端では null', () => {
  assert.equal(neighborCell(0, 0, 'up'), null)
  assert.equal(neighborCell(0, 0, 'left'), null)
  assert.equal(neighborCell(8, 8, 'down'), null)
  assert.equal(neighborCell(2, 5, 'right'), null)
})

test('行・列との変換は元に戻る', () => {
  for (let b = 0; b < 9; b++) for (let c = 0; c < 9; c++) assert.deepEqual(fromRowCol(...toRowCol(b, c)), [b, c])
})
