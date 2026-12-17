import assert from 'node:assert/strict'
import { test } from 'node:test'
import { MIN_FONT_PX, MIN_SCALE, fitFontSize } from './fit.ts'

test('収まるならそのままの大きさ', () => {
  assert.deepEqual(fitFontSize(14, () => true), { size: 14, overflow: false })
})

test('収まる大きさまで縮める', () => {
  const r = fitFontSize(14, (px) => px <= 11)
  assert.equal(r.overflow, false)
  assert.ok(r.size <= 11 && r.size > 11 * 0.9, `size=${r.size}`)
})

test('下限でも収まらなければ overflow', () => {
  assert.deepEqual(fitFontSize(14, () => false), { size: 14 * MIN_SCALE, overflow: true })
})

test('小さい文字は MIN_FONT_PX より縮めない', () => {
  assert.deepEqual(fitFontSize(10, () => false), { size: MIN_FONT_PX, overflow: true })
  assert.deepEqual(fitFontSize(6, () => false), { size: 6, overflow: true })
})
