import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createEmptyChart, getCell, getColor, setCell, setColor } from './chart.ts'
import {
  buildShareUrl,
  decodeChart,
  encodeChart,
  isEmptyChart,
  readShareToken,
  stripShareToken,
} from './share.ts'
import { wrapText } from './render.ts'

test('共有用の文字列からチャートを復元できる', async () => {
  let chart = createEmptyChart()
  chart = setCell(chart, 4, 4, '8球団からドラ1')
  chart = setCell(chart, 0, 0, '柔軟性\n毎日ストレッチ')
  chart = setColor(chart, 4, 1, '#ffd6d6')
  const token = await encodeChart(chart)
  assert.match(token, /^c1\.[A-Za-z0-9_-]+$/)
  const back = await decodeChart(token)
  assert.ok(back)
  assert.equal(getCell(back, 4, 4), '8球団からドラ1')
  assert.equal(getCell(back, 0, 0), '柔軟性\n毎日ストレッチ')
  assert.equal(getColor(back, 1, 4), '#ffd6d6')
})

test('壊れた共有文字列は null', async () => {
  assert.equal(await decodeChart('c1.!!!'), null)
  assert.equal(await decodeChart('c1.AAAA'), null)
  assert.equal(await decodeChart('other'), null)
})

test('共有 URL はハッシュに内容を持ち、空チャートなら短い', async () => {
  const url = await buildShareUrl(createEmptyChart(), 'https://example.com/mandala-chart/')
  assert.ok(url.startsWith('https://example.com/mandala-chart/#c1.'))
  assert.ok(url.length < 200, `too long: ${url.length}`)
})

test('isEmptyChart', () => {
  assert.equal(isEmptyChart(createEmptyChart()), true)
  assert.equal(isEmptyChart(setCell(createEmptyChart(), 0, 0, 'x')), false)
})

test('wrapText は 1 文字ずつ折り返し、改行を保つ', () => {
  const measure = (s: string) => s.length
  assert.deepEqual(wrapText('あいうえお', 2, measure), ['あい', 'うえ', 'お'])
  assert.deepEqual(wrapText('ab\ncd', 5, measure), ['ab', 'cd'])
})

test('?c= に入った共有トークンも読み戻せる', async () => {
  const chart = setCell(createEmptyChart(), 4, 4, '目標')
  const url = `https://example.com/mandala-chart/?x=1&c=${await encodeChart(chart)}`
  const token = readShareToken(url)
  assert.ok(token?.startsWith('c1.'))
  const back = await decodeChart(token!)
  assert.equal(back && getCell(back, 4, 4), '目標')
  assert.equal(stripShareToken(url), '/mandala-chart/?x=1')
})

test('readShareToken は # を優先し、無ければ null', () => {
  assert.equal(readShareToken('https://e.com/?c=c1.a#c1.b'), 'c1.b')
  assert.equal(readShareToken('https://e.com/'), null)
})
