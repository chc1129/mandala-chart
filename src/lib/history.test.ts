import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  HISTORY_LIMIT,
  MERGE_WINDOW_MS,
  canRedo,
  canUndo,
  createHistory,
  historyShortcut,
  record,
  redo,
  undo,
} from './history.ts'

test('元に戻すとやり直しで行き来できる', () => {
  let h = createHistory('a')
  h = record(h, 'b', { at: 0 })
  h = record(h, 'c', { at: 5000 })
  assert.equal(h.present, 'c')
  h = undo(h)
  assert.equal(h.present, 'b')
  h = undo(h)
  assert.equal(h.present, 'a')
  assert.equal(canUndo(h), false)
  assert.equal(undo(h), h)
  h = redo(h)
  h = redo(h)
  assert.equal(h.present, 'c')
  assert.equal(canRedo(h), false)
  assert.equal(redo(h), h)
})

test('同じマスへの続けての入力は 1 回の操作にまとまる', () => {
  let h = createHistory('')
  h = record(h, 'あ', { group: 'cell:0-0', at: 0 })
  h = record(h, 'あい', { group: 'cell:0-0', at: 300 })
  h = record(h, 'あいう', { group: 'cell:0-0', at: 600 })
  assert.equal(h.past.length, 1)
  assert.equal(undo(h).present, '')
})

test('間が空いた入力や別のマスへの入力は別の操作になる', () => {
  let h = createHistory('')
  h = record(h, 'a', { group: 'cell:0-0', at: 0 })
  h = record(h, 'ab', { group: 'cell:0-0', at: MERGE_WINDOW_MS + 1 })
  h = record(h, 'abc', { group: 'cell:0-1', at: MERGE_WINDOW_MS + 2 })
  h = record(h, 'abcd', { at: MERGE_WINDOW_MS + 3 })
  h = record(h, 'abcde', { at: MERGE_WINDOW_MS + 4 })
  assert.equal(h.past.length, 5)
})

test('元に戻した後は同じマスへの入力もまとめない', () => {
  let h = createHistory('')
  h = record(h, 'a', { group: 'cell:0-0', at: 0 })
  h = record(h, 'ab', { group: 'cell:0-0', at: 2000 })
  h = undo(h)
  h = record(h, 'ax', { group: 'cell:0-0', at: 2100 })
  assert.deepEqual(h.past, ['', 'a'])
})

test('新しく編集するとやり直しの候補は消える', () => {
  let h = createHistory('a')
  h = record(h, 'b', { at: 0 })
  h = undo(h)
  h = record(h, 'c', { at: 1 })
  assert.equal(canRedo(h), false)
  assert.equal(undo(h).present, 'a')
})

test('同じ値なら記録しない', () => {
  const h = createHistory('a')
  assert.equal(record(h, 'a', { at: 0 }), h)
})

test('履歴は上限の数まで覚える', () => {
  let h = createHistory(0)
  for (let i = 1; i <= HISTORY_LIMIT + 10; i++) h = record(h, i, { at: i * 10_000 })
  assert.equal(h.past.length, HISTORY_LIMIT)
  assert.equal(h.past[0], 10)
})

test('ショートカットの判定', () => {
  const base = { ctrlKey: false, metaKey: false, shiftKey: false, altKey: false }
  assert.equal(historyShortcut({ ...base, key: 'z', ctrlKey: true }), 'undo')
  assert.equal(historyShortcut({ ...base, key: 'z', metaKey: true }), 'undo')
  assert.equal(historyShortcut({ ...base, key: 'Z', ctrlKey: true, shiftKey: true }), 'redo')
  assert.equal(historyShortcut({ ...base, key: 'y', ctrlKey: true }), 'redo')
  assert.equal(historyShortcut({ ...base, key: 'z' }), null)
  assert.equal(historyShortcut({ ...base, key: 'z', ctrlKey: true, altKey: true }), null)
  assert.equal(historyShortcut({ ...base, key: 'c', ctrlKey: true }), null)
})
