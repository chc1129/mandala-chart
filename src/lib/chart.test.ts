import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  blockProgress,
  cellRole,
  chartProgress,
  createEmptyChart,
  getCell,
  getColor,
  isDone,
  placeholderFor,
  progressPercent,
  setCell,
  setColor,
  setDone,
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

test('行動マスだけ達成にでき、文字のない行動は達成に数えない', () => {
  let chart = createEmptyChart()
  assert.equal(setDone(chart, 4, 0, true), chart)
  assert.equal(setDone(chart, 0, 4, true), chart)
  chart = setDone(chart, 0, 0, true)
  assert.equal(isDone(chart, 0, 0), false)
  chart = setCell(chart, 0, 0, '毎朝走る')
  assert.equal(isDone(chart, 0, 0), true)
  chart = setDone(chart, 0, 0, false)
  assert.equal(isDone(chart, 0, 0), false)
})

test('行動を消すと達成のしるしも外れる', () => {
  let chart = setCell(createEmptyChart(), 1, 2, '本を読む')
  chart = setDone(chart, 1, 2, true)
  chart = setCell(chart, 1, 2, '')
  chart = setCell(chart, 1, 2, '別の行動')
  assert.equal(isDone(chart, 1, 2), false)
})

test('要素ごとと全体の達成率', () => {
  let chart = createEmptyChart()
  assert.deepEqual(chartProgress(chart), { done: 0, total: 0 })
  assert.equal(progressPercent(chartProgress(chart)), 0)
  chart = setCell(chart, 4, 0, '体づくり')
  chart = setCell(chart, 0, 0, 'a')
  chart = setCell(chart, 0, 1, 'b')
  chart = setCell(chart, 0, 2, 'c')
  chart = setCell(chart, 8, 8, 'd')
  chart = setDone(chart, 0, 0, true)
  chart = setDone(chart, 8, 8, true)
  assert.deepEqual(blockProgress(chart, 0), { done: 1, total: 3 })
  assert.deepEqual(blockProgress(chart, 8), { done: 1, total: 1 })
  assert.deepEqual(blockProgress(chart, 4), { done: 0, total: 0 })
  assert.deepEqual(chartProgress(chart), { done: 2, total: 4 })
  assert.equal(progressPercent(chartProgress(chart)), 50)
  assert.equal(progressPercent(blockProgress(chart, 0)), 33)
})
