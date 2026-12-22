import { useEffect, useRef } from 'react'
import { CENTER, INDICES, chartProgress, getCell, getColor, type Chart } from '../lib/chart'
import { startConfetti } from './confetti'

type Props = {
  chart: Chart
  onClose: () => void
}

/** 目標を達成したときのお祝い画面（紙吹雪と、目標・8 つの要素が並んだマンダラ）。表示するときだけ描画する */
export function CelebrationDialog({ chart, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (dialog && !dialog.open) dialog.showModal()
    // 「視差効果を減らす」を設定している人には、動く紙吹雪を出さない
    if (!canvasRef.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    return startConfetti(canvasRef.current)
  }, [])

  // dialog を閉じると、開く前に押していたボタンへフォーカスが戻る（そのあと onClose が呼ばれる）
  const close = () => ref.current?.close()

  return (
    <dialog
      ref={ref}
      className="celebration"
      aria-labelledby="celebration-title"
      aria-describedby="celebration-text"
      onClose={onClose}
      // カードの外を押したら閉じる
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <div className="celebration-card">
        <h2 id="celebration-title">
          達成おめでとう<span aria-hidden="true">🎉</span>
        </h2>
        <p id="celebration-text">{chartProgress(chart).total}個の行動をすべて達成しました！</p>
        <div className="celebration-mandala">
          {INDICES.map((cell) => {
            const color = getColor(chart, CENTER, cell)
            return (
              <div
                key={cell}
                className={cell === CENTER ? 'is-goal' : undefined}
                style={color ? { background: color } : undefined}
              >
                <span>{getCell(chart, CENTER, cell).trim()}</span>
              </div>
            )
          })}
        </div>
        <button type="button" onClick={close}>
          閉じる
        </button>
      </div>
      <canvas ref={canvasRef} className="celebration-confetti" aria-hidden="true" />
    </dialog>
  )
}
