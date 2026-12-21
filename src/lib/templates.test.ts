import assert from 'node:assert/strict'
import { test } from 'node:test'
import { CENTER, INDICES, getCell } from './chart.ts'
import { AROUND, TEMPLATES, chartFromTemplate, findTemplate } from './templates.ts'

test('テンプレートの id は重複せず、どれも 8 つの要素がある', () => {
  assert.equal(new Set(TEMPLATES.map((t) => t.id)).size, TEMPLATES.length)
  for (const t of TEMPLATES) {
    assert.equal(t.elements.length, 8, t.id)
    assert.ok(t.elements.every((e) => e.trim()), t.id)
    assert.ok(t.title && t.description, t.id)
  }
})

test('記入例は目標と 64 の行動がすべて埋まっている', () => {
  const examples = TEMPLATES.filter((t) => t.kind === 'example')
  assert.ok(examples.length > 0)
  for (const t of examples) {
    assert.ok(t.goal.trim(), t.id)
    assert.equal(t.actions?.length, 8, t.id)
    for (const row of t.actions ?? []) {
      assert.equal(row.length, 8, t.id)
      assert.ok(row.every((a) => a.trim()), t.id)
    }
    const chart = chartFromTemplate(t)
    for (const b of INDICES) for (const c of INDICES) assert.ok(getCell(chart, b, c).trim(), `${t.id} ${b}-${c}`)
  }
})

test('テンプレートは要素だけが入り、目標と行動は空', () => {
  const t = findTemplate('template-life')
  assert.ok(t)
  const chart = chartFromTemplate(t)
  assert.equal(getCell(chart, CENTER, CENTER), '')
  assert.equal(getCell(chart, CENTER, 0), '仕事')
  assert.equal(getCell(chart, 0, CENTER), '仕事')
  assert.equal(getCell(chart, 8, CENTER), '心')
  for (const b of AROUND) for (const c of AROUND) assert.equal(getCell(chart, b, c), '')
})

test('記入例の要素と行動は正しいブロックに入る', () => {
  const t = findTemplate('example-english')
  assert.ok(t && t.actions)
  const chart = chartFromTemplate(t)
  assert.equal(getCell(chart, CENTER, CENTER), t.goal)
  assert.equal(getCell(chart, 5, CENTER), t.elements[4])
  assert.equal(getCell(chart, 5, 0), t.actions[4][0])
  assert.equal(getCell(chart, 5, 8), t.actions[4][7])
})
