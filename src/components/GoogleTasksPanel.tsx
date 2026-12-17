import { useMemo, useState } from 'react'
import type { Chart } from '../lib/chart'
import { GOOGLE_CLIENT_ID, getAccessToken, sendTasks } from '../lib/googleTasks'
import { actionKey, buildTaskPlan, collectTodoGroups, countTasks, defaultListTitle } from '../lib/todo'

type Props = { chart: Chart }

type Status = { kind: 'info' | 'error'; text: string } | null

/** チャートの行動を選んで Google ToDo リストに送る */
export function GoogleTasksPanel({ chart }: Props) {
  const [open, setOpen] = useState(false)
  const groups = useMemo(() => collectTodoGroups(chart), [chart])
  const allKeys = useMemo(() => groups.flatMap((g) => g.actions.map((a) => actionKey(a.block, a.cell))), [groups])
  // 選択を外したマスだけ覚えておく（新しく書いた行動は最初から選択された状態にする）
  const [unchecked, setUnchecked] = useState<Set<string>>(() => new Set())
  const [nested, setNested] = useState(true)
  const [listTitle, setListTitle] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState<Status>(null)

  const selected = useMemo(() => new Set(allKeys.filter((k) => !unchecked.has(k))), [allKeys, unchecked])
  const plan = buildTaskPlan(groups, selected, nested)
  const total = countTasks(plan)
  const title = (listTitle ?? defaultListTitle(chart)).trim()

  function toggle(keys: string[], on: boolean) {
    setUnchecked((prev) => {
      const next = new Set(prev)
      for (const k of keys) {
        if (on) next.delete(k)
        else next.add(k)
      }
      return next
    })
  }

  async function send() {
    setBusy(true)
    setStatus({ kind: 'info', text: 'Google にログインしています…' })
    try {
      const token = await getAccessToken()
      setStatus({ kind: 'info', text: `送信中… 0 / ${total}` })
      const { sent } = await sendTasks(token, title || 'マンダラチャート', plan, {
        onProgress: (done) => setStatus({ kind: 'info', text: `送信中… ${done} / ${total}` }),
      })
      setStatus({ kind: 'info', text: `「${title || 'マンダラチャート'}」リストに ${sent} 件のタスクを追加しました` })
    } catch (e) {
      setStatus({ kind: 'error', text: e instanceof Error ? e.message : '送信に失敗しました' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="tasks">
      <button
        type="button"
        className="tasks-toggle"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        {open ? '▾' : '▸'} Google ToDo リストに送る
      </button>
      {open && (
        <div className="tasks-panel">
          {!GOOGLE_CLIENT_ID && (
            <p className="tasks-note is-error">
              Google 連携が設定されていないため、送信できません（OAuth クライアント ID が未設定です）。
            </p>
          )}
          {groups.length === 0 ? (
            <p className="tasks-note">外側のブロックに「行動」を書き込むと、ここから Google ToDo リストに送れます。</p>
          ) : (
            <>
              <div className="tasks-bulk">
                <button type="button" onClick={() => toggle(allKeys, true)}>すべて選択</button>
                <button type="button" onClick={() => toggle(allKeys, false)}>選択を解除</button>
              </div>
              <ul className="tasks-groups">
                {groups.map((g) => {
                  const keys = g.actions.map((a) => actionKey(a.block, a.cell))
                  const count = keys.filter((k) => selected.has(k)).length
                  return (
                    <li key={g.element} className="tasks-group">
                      <label className="tasks-group-title">
                        <input
                          type="checkbox"
                          checked={keys.length > 0 && count === keys.length}
                          ref={(el) => {
                            if (el) el.indeterminate = count > 0 && count < keys.length
                          }}
                          disabled={keys.length === 0}
                          onChange={(e) => toggle(keys, e.target.checked)}
                        />
                        {g.title}
                      </label>
                      {g.actions.length === 0 ? (
                        <p className="tasks-empty">行動が書かれていません</p>
                      ) : (
                        <ul className="tasks-actions">
                          {g.actions.map((a) => {
                            const k = actionKey(a.block, a.cell)
                            return (
                              <li key={k}>
                                <label>
                                  <input
                                    type="checkbox"
                                    checked={selected.has(k)}
                                    onChange={(e) => toggle([k], e.target.checked)}
                                  />
                                  {a.text}
                                </label>
                              </li>
                            )
                          })}
                        </ul>
                      )}
                    </li>
                  )
                })}
              </ul>
              <div className="tasks-options">
                <label className="tasks-list-name">
                  送り先のリスト名
                  <input
                    type="text"
                    value={listTitle ?? defaultListTitle(chart)}
                    maxLength={100}
                    onChange={(e) => setListTitle(e.target.value)}
                  />
                </label>
                <label className="tasks-nested">
                  <input type="checkbox" checked={nested} onChange={(e) => setNested(e.target.checked)} />
                  要素を親タスクにして、行動をサブタスクにする
                </label>
                <p className="tasks-note">同じ名前のリストがあればそこに追加し、なければ新しく作ります。</p>
              </div>
              <div className="action-buttons">
                <button type="button" disabled={busy || total === 0 || !GOOGLE_CLIENT_ID} onClick={send}>
                  {total} 件を Google ToDo リストに送る
                </button>
              </div>
            </>
          )}
          {status && (
            <p className={status.kind === 'error' ? 'action-status is-error' : 'action-status'} role="status">
              {status.text}
            </p>
          )}
        </div>
      )}
    </section>
  )
}
