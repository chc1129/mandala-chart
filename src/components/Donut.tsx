import { PROGRESS_LABELS, PROGRESS_STEPS, progressPercent, type Progress } from '../lib/chart'
import { levelColor } from './levelColor'


/**
 * 達成率のドーナツ型の円グラフ。
 * 段階ごとの行動の数で色分けし（達成 → もう少し → 半分 → 着手 → 未着手 の順に 12 時から時計回り）、
 * 真ん中に達成率（進み具合の平均）を出す。
 */
export function Donut({ progress, size, label }: { progress: Progress; size: number; label: string }) {
  const percent = progressPercent(progress)
  const stroke = size * 0.16
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const shown = [...PROGRESS_STEPS]
    .map((step, i) => ({ step, count: progress.counts[i] }))
    .reverse()
    .filter((s) => s.count > 0)
  const lengths = shown.map((s) => (s.count / progress.total) * c)
  const segments = shown.map((s, i) => ({
    ...s,
    len: lengths[i],
    offset: lengths.slice(0, i).reduce((a, b) => a + b, 0),
  }))
  const breakdown = PROGRESS_STEPS.map((step, i) => `${PROGRESS_LABELS[step]} ${progress.counts[i]}`).join('、')
  return (
    <svg
      className="donut"
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label={progress.total ? `${label} ${percent}%（${breakdown}）` : `${label}: 行動がまだありません`}
    >
      <g transform={`rotate(-90 ${size / 2} ${size / 2})`}>
        <circle className="donut-track" cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke} fill="none" />
        {segments.map((s) => (
          <circle
            key={s.step}
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={levelColor(s.step)}
            strokeWidth={stroke}
            // 隣の色との間にすき間を少しあける（1 色だけのときは輪を閉じる）
            strokeDasharray={`${segments.length > 1 ? Math.max(0, s.len - 1.5) : s.len} ${c}`}
            strokeDashoffset={-s.offset}
          />
        ))}
      </g>
      <text className="donut-text" x="50%" y="50%" dominantBaseline="central" textAnchor="middle" fontSize={size * (progress.total && percent === 100 ? 0.2 : 0.24)}>
        {progress.total ? `${percent}%` : '–'}
      </text>
    </svg>
  )
}
