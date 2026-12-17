import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createEmptyChart, setCell } from './chart.ts'
import { actionKey, buildTaskPlan, collectTodoGroups, countTasks, defaultListTitle } from './todo.ts'

function sample() {
  let chart = createEmptyChart()
  chart = setCell(chart, 4, 4, '  目標  ')
  chart = setCell(chart, 4, 0, '健康')
  chart = setCell(chart, 0, 0, '毎朝走る')
  chart = setCell(chart, 0, 8, ' 早寝 ')
  chart = setCell(chart, 8, 1, '本を読む') // 要素8 は未入力
  chart = setCell(chart, 4, 2, '仕事') // 行動なし
  return chart
}

test('要素ごとに文字が入った行動マスをまとめる', () => {
  const groups = collectTodoGroups(sample())
  assert.deepEqual(groups.map((g) => g.title), ['健康', '仕事', '要素8'])
  assert.deepEqual(groups[0].actions.map((a) => a.text), ['毎朝走る', '早寝'])
  assert.deepEqual(groups[1].actions, [])
  assert.deepEqual(groups[2].actions, [{ block: 8, cell: 1, text: '本を読む' }])
  assert.deepEqual(collectTodoGroups(createEmptyChart()), [])
})

test('選んだ行動だけを、要素を親にしたタスクにする', () => {
  const groups = collectTodoGroups(sample())
  const selected = new Set([actionKey(0, 0), actionKey(8, 1)])
  const nested = buildTaskPlan(groups, selected, true)
  assert.deepEqual(nested, [
    { title: '健康', children: ['毎朝走る'] },
    { title: '要素8', children: ['本を読む'] },
  ])
  assert.equal(countTasks(nested), 4)
  const flat = buildTaskPlan(groups, selected, false)
  assert.deepEqual(flat, [
    { title: '毎朝走る', children: [] },
    { title: '本を読む', children: [] },
  ])
  assert.equal(countTasks(flat), 2)
  assert.deepEqual(buildTaskPlan(groups, new Set(), true), [])
})

test('送り先リスト名の初期値は目標から作る', () => {
  assert.equal(defaultListTitle(sample()), 'マンダラチャート：目標')
  assert.equal(defaultListTitle(createEmptyChart()), 'マンダラチャート')
})
