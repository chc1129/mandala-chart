import assert from 'node:assert/strict'
import { test } from 'node:test'
import { CELEBRATION_KEY, isGoalAchieved, justAchieved, loadCelebration, saveCelebration } from './celebration.ts'
import { createEmptyChart, setCell, setProgress } from './chart.ts'

test('文字が入った行動がすべて達成になったときだけ、目標を達成したとみなす', () => {
  const empty = createEmptyChart()
  assert.equal(isGoalAchieved(empty), false)
  const written = setCell(setCell(empty, 0, 0, '走る'), 8, 1, '早く寝る')
  const half = setProgress(written, 0, 0, 100)
  assert.equal(isGoalAchieved(half), false)
  assert.equal(isGoalAchieved(setProgress(half, 8, 1, 75)), false)
  assert.equal(isGoalAchieved(setProgress(half, 8, 1, 100)), true)
})

test('お祝いするのは達成した瞬間だけ', () => {
  const before = setCell(createEmptyChart(), 0, 0, '走る')
  const after = setProgress(before, 0, 0, 100)
  assert.equal(justAchieved(before, after), true)
  assert.equal(justAchieved(after, after), false)
  assert.equal(justAchieved(after, before), false)
})

test('お祝いモードは既定でオン、オフにすると次もオフで開く', () => {
  const map = new Map<string, string>()
  const storage = { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => void map.set(k, v) }
  assert.equal(loadCelebration(storage), true)
  saveCelebration(false, storage)
  assert.equal(map.get(CELEBRATION_KEY), 'off')
  assert.equal(loadCelebration(storage), false)
  saveCelebration(true, storage)
  assert.equal(loadCelebration(storage), true)
})

test('ストレージが使えなくても例外を投げない', () => {
  const denied = () => {
    throw new Error('denied')
  }
  assert.equal(loadCelebration({ getItem: denied }), true)
  assert.doesNotThrow(() => saveCelebration(false, { setItem: denied }))
})
