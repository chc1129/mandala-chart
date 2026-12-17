import assert from 'node:assert/strict'
import { test } from 'node:test'
import { arrowMove } from './keys.ts'

const key = (k: string, extra = {}) => ({
  key: k,
  shiftKey: false,
  ctrlKey: false,
  altKey: false,
  metaKey: false,
  isComposing: false,
  ...extra,
})

test('空のマスではどの矢印でも移る', () => {
  for (const [k, d] of [['ArrowUp', 'up'], ['ArrowDown', 'down'], ['ArrowLeft', 'left'], ['ArrowRight', 'right']]) {
    assert.equal(arrowMove(key(k), '', 0, 0), d)
  }
})

test('左右はカーソルが端にあるときだけ移る', () => {
  assert.equal(arrowMove(key('ArrowLeft'), 'abc', 0, 0), 'left')
  assert.equal(arrowMove(key('ArrowLeft'), 'abc', 1, 1), null)
  assert.equal(arrowMove(key('ArrowRight'), 'abc', 3, 3), 'right')
  assert.equal(arrowMove(key('ArrowRight'), 'abc', 2, 2), null)
})

test('上下は改行をまたがないときだけ移る', () => {
  const v = 'ab\ncd'
  assert.equal(arrowMove(key('ArrowUp'), v, 1, 1), 'up')
  assert.equal(arrowMove(key('ArrowUp'), v, 4, 4), null)
  assert.equal(arrowMove(key('ArrowUp'), v, 3, 3), null)
  assert.equal(arrowMove(key('ArrowDown'), v, 4, 4), 'down')
  assert.equal(arrowMove(key('ArrowDown'), v, 1, 1), null)
  assert.equal(arrowMove(key('ArrowDown'), v, 2, 2), null)
})

test('範囲選択中・修飾キー付き・変換中・矢印以外は移らない', () => {
  assert.equal(arrowMove(key('ArrowLeft'), 'abc', 0, 2), null)
  assert.equal(arrowMove(key('ArrowLeft', { shiftKey: true }), '', 0, 0), null)
  assert.equal(arrowMove(key('ArrowLeft', { ctrlKey: true }), '', 0, 0), null)
  assert.equal(arrowMove(key('ArrowLeft', { isComposing: true }), '', 0, 0), null)
  assert.equal(arrowMove(key('Enter'), '', 0, 0), null)
})
