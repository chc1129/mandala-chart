import { chartProgress, type Chart } from './chart.ts'

/**
 * 目標を達成したときのお祝い。
 * 「目標を達成した」は、文字が入っている行動がすべて「達成」になったこととする。
 */
export const CELEBRATION_KEY = 'mandala-chart:celebration'

/** 目標を達成しているか（行動が 1 つもないチャートは達成とみなさない） */
export function isGoalAchieved(chart: Chart): boolean {
  const p = chartProgress(chart)
  return p.total > 0 && p.sum === p.total * 100
}

/** この変更でちょうど目標を達成したか（すでに達成していたチャートでは false） */
export function justAchieved(prev: Chart, next: Chart): boolean {
  return !isGoalAchieved(prev) && isGoalAchieved(next)
}

/** お祝いモードのオン／オフ（既定はオン） */
export function loadCelebration(storage: Pick<Storage, 'getItem'> = localStorage): boolean {
  try {
    return storage.getItem(CELEBRATION_KEY) !== 'off'
  } catch {
    return true
  }
}

export function saveCelebration(on: boolean, storage: Pick<Storage, 'setItem'> = localStorage): void {
  try {
    storage.setItem(CELEBRATION_KEY, on ? 'on' : 'off')
  } catch {
    // 覚えられなくても、今開いている画面の設定は切り替わる
  }
}
