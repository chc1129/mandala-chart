import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  blockProgress,
  cellRole,
  chartProgress,
  createEmptyChart,
  getCell,
  getColor,
  getProgress,
  isDone,
  nextProgress,
  placeholderFor,
  progressPercent,
  setCell,
  setColor,
  setProgress,
  snapProgress,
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

test('行動マスだけ進み具合を付けられ、文字のない行動は 0 として扱う', () => {
  let chart = createEmptyChart()
  assert.equal(setProgress(chart, 4, 0, 100), chart)
  assert.equal(setProgress(chart, 0, 4, 100), chart)
  chart = setProgress(chart, 0, 0, 50)
  assert.equal(getProgress(chart, 0, 0), 0)
  chart = setCell(chart, 0, 0, '毎朝走る')
  assert.equal(getProgress(chart, 0, 0), 50)
  assert.equal(isDone(chart, 0, 0), false)
  chart = setProgress(chart, 0, 0, 100)
  assert.equal(isDone(chart, 0, 0), true)
})

test('進み具合は 5 段階に丸め、押すたびに次の段階へ進む', () => {
  assert.equal(snapProgress(60), 50)
  assert.equal(snapProgress(140), 100)
  assert.equal(snapProgress(-3), 0)
  assert.equal(snapProgress('x'), 0)
  assert.deepEqual([0, 25, 50, 75, 100].map(nextProgress), [25, 50, 75, 100, 0])
})

test('行動を消すと進み具合も戻る', () => {
  let chart = setCell(createEmptyChart(), 1, 2, '本を読む')
  chart = setProgress(chart, 1, 2, 75)
  chart = setCell(chart, 1, 2, '')
  chart = setCell(chart, 1, 2, '別の行動')
  assert.equal(getProgress(chart, 1, 2), 0)
})

test('要素ごとと全体の達成率は進み具合の平均', () => {
  let chart = createEmptyChart()
  assert.deepEqual(chartProgress(chart), { total: 0, sum: 0, counts: [0, 0, 0, 0, 0] })
  assert.equal(progressPercent(chartProgress(chart)), 0)
  chart = setCell(chart, 4, 0, '体づくり')
  chart = setCell(chart, 0, 0, 'a')
  chart = setCell(chart, 0, 1, 'b')
  chart = setCell(chart, 0, 2, 'c')
  chart = setCell(chart, 8, 8, 'd')
  chart = setProgress(chart, 0, 0, 100)
  chart = setProgress(chart, 0, 1, 25)
  chart = setProgress(chart, 8, 8, 50)
  assert.deepEqual(blockProgress(chart, 0), { total: 3, sum: 125, counts: [1, 1, 0, 0, 1] })
  assert.equal(progressPercent(blockProgress(chart, 0)), 42)
  assert.deepEqual(blockProgress(chart, 4), { total: 0, sum: 0, counts: [0, 0, 0, 0, 0] })
  assert.deepEqual(chartProgress(chart), { total: 4, sum: 175, counts: [1, 1, 1, 0, 1] })
  assert.equal(progressPercent(chartProgress(chart)), 44)
})

test('達成率は、残りがわずかでも全部達成するまで 100% にならない', () => {
  assert.equal(progressPercent({ total: 64, sum: 6375, counts: [0, 0, 0, 1, 63] }), 99)
  assert.equal(progressPercent({ total: 64, sum: 6400, counts: [0, 0, 0, 0, 64] }), 100)
})
