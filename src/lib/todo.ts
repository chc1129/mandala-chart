/**
 * マンダラチャートの「要素」と「行動」を、Google ToDo リストに送るためのタスクに変換する。
 */
import { CENTER, INDICES, elementNumber, type Chart } from './chart.ts'

export type ActionItem = {
  /** 行動マスの位置（外側ブロック・マス番号） */
  block: number
  cell: number
  text: string
}

export type TodoGroup = {
  /** 要素の位置（中央ブロックのマス番号 = 外側ブロック番号） */
  element: number
  /** 要素の文字（未入力なら「要素N」） */
  title: string
  actions: ActionItem[]
}

/** Google に送るタスク。children はサブタスク */
export type TaskPlan = { title: string; children: string[] }

export const ELEMENTS = INDICES.filter((i) => i !== CENTER)

export function actionKey(block: number, cell: number): string {
  return `${block}-${cell}`
}

/** 文字が入っている行動マスを要素ごとにまとめる。要素にも行動にも何もなければ除く */
export function collectTodoGroups(chart: Chart): TodoGroup[] {
  return ELEMENTS.flatMap((element) => {
    const name = chart.cells[CENTER][element].trim()
    const actions = INDICES.filter((cell) => cell !== CENTER)
      .map((cell) => ({ block: element, cell, text: chart.cells[element][cell].trim() }))
      .filter((a) => a.text)
    if (!name && actions.length === 0) return []
    return [{ element, title: name || `要素${elementNumber(element)}`, actions }]
  })
}

/**
 * 選んだ行動を送信用のタスクにする。
 * nested が true なら「要素」を親タスク、「行動」をそのサブタスクにする。false なら行動だけを並べる。
 */
export function buildTaskPlan(groups: TodoGroup[], selected: ReadonlySet<string>, nested: boolean): TaskPlan[] {
  const plan: TaskPlan[] = []
  for (const g of groups) {
    const picked = g.actions.filter((a) => selected.has(actionKey(a.block, a.cell))).map((a) => a.text)
    if (picked.length === 0) continue
    if (nested) plan.push({ title: g.title, children: picked })
    else plan.push(...picked.map((title) => ({ title, children: [] })))
  }
  return plan
}

export function countTasks(plan: TaskPlan[]): number {
  return plan.reduce((n, t) => n + 1 + t.children.length, 0)
}

/** 送り先リスト名の初期値 */
export function defaultListTitle(chart: Chart): string {
  const goal = chart.cells[CENTER][CENTER].trim().replace(/\s+/g, ' ')
  return goal ? `マンダラチャート：${goal}`.slice(0, 100) : 'マンダラチャート'
}
