import assert from 'node:assert/strict'
import { test } from 'node:test'
import { THEME_KEY, loadThemePref, parseThemePref, resolveTheme, saveThemePref } from './theme.ts'

test('不明な値は system として扱う', () => {
  assert.equal(parseThemePref(null), 'system')
  assert.equal(parseThemePref('blue'), 'system')
  assert.equal(parseThemePref('dark'), 'dark')
  assert.equal(parseThemePref('light'), 'light')
})

test('system は OS の設定に従い、明示した選択はそれを優先する', () => {
  assert.equal(resolveTheme('system', true), 'dark')
  assert.equal(resolveTheme('system', false), 'light')
  assert.equal(resolveTheme('light', true), 'light')
  assert.equal(resolveTheme('dark', false), 'dark')
})

test('保存と読み込み（system は保存を消す）', () => {
  const map = new Map<string, string>()
  const storage = {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
  }
  saveThemePref('dark', storage)
  assert.equal(map.get(THEME_KEY), 'dark')
  assert.equal(loadThemePref(storage), 'dark')
  saveThemePref('system', storage)
  assert.equal(map.has(THEME_KEY), false)
  assert.equal(loadThemePref(storage), 'system')
})

test('ストレージが使えなくても落ちない', () => {
  const broken = {
    getItem: () => {
      throw new Error('denied')
    },
    setItem: () => {
      throw new Error('denied')
    },
    removeItem: () => {
      throw new Error('denied')
    },
  }
  assert.equal(loadThemePref(broken), 'system')
  assert.doesNotThrow(() => saveThemePref('dark', broken))
})
