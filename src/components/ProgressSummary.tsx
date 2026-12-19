import {
  CENTER,
  PROGRESS_LABELS,
  PROGRESS_STEPS,
  blockProgress,
  chartProgress,
  elementNumber,
  getCell,
  progressPercent,
  type Chart,
  type Progress,
} from '../lib/chart'
import { ELEMENTS } from '../lib/todo'

type Props = {
  chart: Chart
  /** 拡大表示しているブロック（その要素の円グラフを目立たせる） */
  focusBlock: number | null
  /** 選んでいる行動マスの進み具合（行動マスを選んでいなければ null） */
  selectedProgress: number | null
  onPickProgress: (value: number) => void
  onFocusBlock: (block: number) => void
}

/** 進み具合の段階ごとの色（CSS 変数。ダークモードでは明るめになる） */
const levelColor = (step: number) => `var(--p${step})`

/**
 * 達成率のドーナツ型の円グラフ。
 * 段階ごとの行動の数で色分けし（達成 → もう少し → 半分 → 着手 → 未着手 の順に 12 時から時計回り）、
 * 真ん中に達成率（進み具合の平均）を出す。
 */
function Donut({ progress, size, label }: { progress: Progress; size: number; label: string }) {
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

/** 達成率の円グラフ（全体と要素ごと）と、選んだ行動の進み具合を変えるボタン */
export function ProgressSummary({ chart, focusBlock, selectedProgress, onPickProgress, onFocusBlock }: Props) {
  const total = chartProgress(chart)
  return (
    <section className="progress" aria-label="達成率">
      <div className="progress-total">
        <Donut progress={total} size={112} label="全体の達成率" />
        <div className="progress-total-body">
          <div className="progress-title">全体の達成率</div>
          <ul className="progress-legend">
            {PROGRESS_STEPS.map((step, i) => (
              <li key={step}>
                <span className="legend-dot" style={{ background: levelColor(step) }} />
                {PROGRESS_LABELS[step]}
                <span className="legend-count">{total.counts[i]}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <ul className="progress-elements" aria-label="要素ごとの達成率">
        {ELEMENTS.map((element) => {
          const name = getCell(chart, CENTER, element).trim() || `要素${elementNumber(element)}`
          return (
            <li key={element}>
              <button
                type="button"
                className={focusBlock === element ? 'progress-element is-active' : 'progress-element'}
                title={`${name}のブロックを表示`}
                onClick={() => onFocusBlock(element)}
              >
                <Donut progress={blockProgress(chart, element)} size={48} label={`${name}の達成率`} />
                <span className="progress-element-name">{name}</span>
              </button>
            </li>
          )
        })}
      </ul>
      <div className="progress-picker" role="group" aria-label="選んだ行動の進み具合">
        <span className="progress-picker-label">
          {selectedProgress === null ? '行動を選ぶと進み具合を付けられます' : '選んだ行動の進み具合'}
        </span>
        <div className="progress-picker-buttons">
          {PROGRESS_STEPS.map((step) => (
            <button
              key={step}
              type="button"
              className={selectedProgress === step ? 'is-active' : undefined}
              aria-pressed={selectedProgress === step}
              disabled={selectedProgress === null}
              // マスのフォーカスを外さずに押せるようにする
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => onPickProgress(step)}
            >
              <span className="legend-dot" style={{ background: levelColor(step) }} />
              {PROGRESS_LABELS[step]}
              {step > 0 && step < 100 && <span className="picker-percent">{step}%</span>}
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}
