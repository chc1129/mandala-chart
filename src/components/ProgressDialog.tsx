import { useEffect, useRef } from 'react'
import {
  CENTER,
  PROGRESS_LABELS,
  PROGRESS_STEPS,
  blockProgress,
  chartProgress,
  elementNumber,
  getCell,
  type Chart,
} from '../lib/chart'
import { ELEMENTS } from '../lib/todo'
import { Donut } from './Donut'
import { levelColor } from './levelColor'

type Props = {
  open: boolean
  chart: Chart
  onClose: () => void
  /** 要素を押したとき（そのブロックを進捗モードで拡大表示する） */
  onPickElement: (block: number) => void
}

/** 達成率のポップアップ（全体と要素ごとの円グラフ）。チャートの画面とは分けて、振り返るときだけ開く */
export function ProgressDialog({ open, chart, onClose, onPickElement }: Props) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  const total = chartProgress(chart)
  return (
    <dialog
      ref={ref}
      className="progress-dialog"
      aria-labelledby="progress-dialog-title"
      // Esc で閉じたときも状態を合わせる
      onClose={onClose}
      // 枠の外（背景）を押したら閉じる
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="progress-dialog-body">
        <div className="progress-dialog-head">
          <h2 id="progress-dialog-title">達成率</h2>
          <button type="button" className="dialog-close" onClick={onClose} aria-label="閉じる">
            ×
          </button>
        </div>
        {total.total === 0 ? (
          <p className="progress-empty">外側のブロックに行動を書くと、ここに達成率が表示されます。</p>
        ) : (
          <>
            <div className="progress-total">
              <Donut progress={total} size={132} label="全体の達成率" />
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
            <h3 className="progress-subtitle">要素ごと</h3>
            <ul className="progress-elements">
              {ELEMENTS.map((element) => {
                const name = getCell(chart, CENTER, element).trim() || `要素${elementNumber(element)}`
                const p = blockProgress(chart, element)
                return (
                  <li key={element}>
                    <button
                      type="button"
                      className="progress-element"
                      onClick={() => onPickElement(element)}
                      title={`${name}のブロックを表示`}
                    >
                      <Donut progress={p} size={44} label={`${name}の達成率`} />
                      <span className="progress-element-name">{name}</span>
                      <span className="progress-element-count">
                        {p.total ? `達成 ${p.counts[PROGRESS_STEPS.length - 1]} / ${p.total}` : '行動なし'}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </>
        )}
      </div>
    </dialog>
  )
}
