import assert from 'node:assert/strict'
import { test } from 'node:test'
import { VIEW_MODE_KEY, loadViewMode, parseViewMode, saveViewMode } from './viewMode.ts'

test('表示モードは既定で「作る」、保存した「進捗」は次も進捗で開く', () => {
  assert.equal(parseViewMode(null), 'edit')
  assert.equal(parseViewMode('xxx'), 'edit')
  assert.equal(parseViewMode('progress'), 'progress')
  const map = new Map<string, string>()
  const storage = { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => void map.set(k, v) }
  assert.equal(loadViewMode(storage), 'edit')
  saveViewMode('progress', storage)
  assert.equal(map.get(VIEW_MODE_KEY), 'progress')
  assert.equal(loadViewMode(storage), 'progress')
})

test('ストレージが使えなくても例外を投げない', () => {
  const broken = {
    getItem: () => {
      throw new Error('denied')
    },
    setItem: () => {
      throw new Error('denied')
    },
  }
  assert.equal(loadViewMode(broken), 'edit')
  assert.doesNotThrow(() => saveViewMode('progress', broken))
})
