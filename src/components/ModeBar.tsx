import { PROGRESS_LABELS, PROGRESS_STEPS, progressPercent, type Progress } from '../lib/chart'
import type { ViewMode } from '../lib/viewMode'
import { levelColor } from './levelColor'

type Props = {
  mode: ViewMode
  onModeChange: (mode: ViewMode) => void
  /** チャート全体の進み具合（達成率ボタンに出す） */
  total: Progress
  onOpenDashboard: () => void
  /** お祝いモード（目標を達成したときにお祝いの画面を出す）がオンか */
  celebration: boolean
  onCelebrationChange: (on: boolean) => void
  /** 行動がすべて達成になっているか */
  achieved: boolean
  /** お祝いの画面を開く */
  onCelebrate: () => void
  /** 選んでいる行動マスの進み具合（行動マスを選んでいなければ null） */
  selectedProgress: number | null
  onPickProgress: (value: number) => void
}

/**
 * 「作る」「進捗」の切り替えと、達成率のポップアップを開くボタン。
 * 進捗モードのときだけ、お祝いモードの切り替えと、選んだ行動の進み具合を付けるボタンを出す。
 */
export function ModeBar({
  mode,
  onModeChange,
  total,
  onOpenDashboard,
  celebration,
  onCelebrationChange,
  achieved,
  onCelebrate,
  selectedProgress,
  onPickProgress,
}: Props) {
  return (
    <div className="modebar">
      <div className="modebar-row">
        <div className="mode-switch" role="group" aria-label="表示モード">
          <button
            type="button"
            className={mode === 'edit' ? 'is-active' : undefined}
            aria-pressed={mode === 'edit'}
            onClick={() => onModeChange('edit')}
          >
            作る
          </button>
          <button
            type="button"
            className={mode === 'progress' ? 'is-active' : undefined}
            aria-pressed={mode === 'progress'}
            onClick={() => onModeChange('progress')}
          >
            進捗
          </button>
        </div>
        <button type="button" className="dashboard-button" onClick={onOpenDashboard} aria-haspopup="dialog">
          達成率{total.total > 0 && <strong>{progressPercent(total)}%</strong>}
        </button>
        {mode === 'progress' && (
          <label className="celebration-toggle" title="行動がすべて達成になったときに、お祝いの画面を出します">
            <input type="checkbox" checked={celebration} onChange={(e) => onCelebrationChange(e.target.checked)} />
            お祝いモード
          </label>
        )}
        {mode === 'progress' && celebration && achieved && (
          <button type="button" className="dashboard-button" onClick={onCelebrate} aria-haspopup="dialog">
            お祝いを見る
          </button>
        )}
      </div>
      {mode === 'progress' && (
        <div className="progress-picker" role="group" aria-label="選んだ行動の進み具合">
          <span className="progress-picker-label">
            {selectedProgress === null ? '行動のマスを選ぶか、右上の丸を押して進み具合を付けます' : '選んだ行動の進み具合'}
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
      )}
    </div>
  )
}
