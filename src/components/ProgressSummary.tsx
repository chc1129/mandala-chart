import { CENTER, blockProgress, chartProgress, elementNumber, getCell, progressPercent, type Chart, type Progress } from '../lib/chart'

type Props = {
  chart: Chart
  /** 拡大表示しているブロック（外側ブロックなら、その要素の達成率も出す） */
  focusBlock: number | null
  /** 選んでいる行動マスが達成か（行動マスを選んでいなければ null） */
  selectedDone: boolean | null
  onToggleSelected: () => void
}

function Meter({ label, progress }: { label: string; progress: Progress }) {
  const percent = progressPercent(progress)
  return (
    <div className="progress-meter">
      <div className="progress-head">
        <span className="progress-label">{label}</span>
        <span className="progress-value">
          <strong>{percent}%</strong>
          <span className="progress-count">
            {progress.done} / {progress.total} 行動
          </span>
        </span>
      </div>
      <div
        className="progress-bar"
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-valuetext={`${progress.total} 行動中 ${progress.done} 達成（${percent}%）`}
      >
        <span style={{ width: `${percent}%` }} />
      </div>
    </div>
  )
}

/** 行動の達成率と、選んだ行動の達成を切り替えるボタン */
export function ProgressSummary({ chart, focusBlock, selectedDone, onToggleSelected }: Props) {
  const total = chartProgress(chart)
  const element = focusBlock !== null && focusBlock !== CENTER ? focusBlock : null
  const elementName = element === null ? '' : getCell(chart, CENTER, element).trim() || `要素${elementNumber(element)}`
  return (
    <section className="progress" aria-label="達成率">
      <div className="progress-meters">
        <Meter label="全体の達成率" progress={total} />
        {element !== null && <Meter label={`${elementName}の達成率`} progress={blockProgress(chart, element)} />}
      </div>
      <button
        type="button"
        className={selectedDone ? 'progress-toggle is-done' : 'progress-toggle'}
        disabled={selectedDone === null}
        aria-pressed={selectedDone ?? undefined}
        // マスのフォーカスを外さずに押せるようにする
        onMouseDown={(e) => e.preventDefault()}
        onClick={onToggleSelected}
      >
        {selectedDone === null ? '行動を選ぶと達成にできます' : selectedDone ? '✓ 達成（未達成に戻す）' : '選んだ行動を達成にする'}
      </button>
    </section>
  )
}
