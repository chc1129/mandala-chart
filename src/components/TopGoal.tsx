import { PRIORITY_LABELS, chartTitle, type ChartMeta } from '../lib/library'

type Props = {
  charts: ChartMeta[]
  /** いちばん優先度が高いチャート（なければ null） */
  top: ChartMeta | null
  activeId: string
  onOpen: (id: string) => void
}

/** いちばん優先度が高い目標を、チャートの上に大きく表示する */
export function TopGoal({ charts, top, activeId, onOpen }: Props) {
  if (!top) {
    // 複数のチャートがあるときだけ、優先度を設定できることを知らせる
    if (charts.length < 2) return null
    return <p className="top-goal-hint">チャートごとに「優先度」を設定すると、いちばん優先度が高い目標がここに表示されます。</p>
  }
  const goal = top.goal.trim()
  const title = chartTitle(top)
  // 名前を付けたチャートは、名前と目標の両方を見せる
  const sub = top.name.trim() && goal && goal !== title ? title : ''
  return (
    <section className="top-goal" aria-label="最優先の目標">
      <div className="top-goal-text">
        <span className="top-goal-label">
          最優先の目標<span className="priority-badge priority-3">優先度 {PRIORITY_LABELS[top.priority]}</span>
        </span>
        <strong className="top-goal-goal">{goal || title}</strong>
        {sub && <span className="top-goal-sub">チャート「{sub}」</span>}
      </div>
      {top.id === activeId ? (
        <span className="top-goal-current">表示中</span>
      ) : (
        <button type="button" className="top-goal-open" onClick={() => onOpen(top.id)}>
          このチャートを開く
        </button>
      )}
    </section>
  )
}
