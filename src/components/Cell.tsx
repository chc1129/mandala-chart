import { useLayoutEffect, useRef } from 'react'
import { PROGRESS_LABELS, cellRole, nextProgress, placeholderFor } from '../lib/chart'
import { fitFontSize } from '../lib/fit'

type Props = {
  block: number
  cell: number
  value: string
  color: string
  selected: boolean
  /** 行動マスなら進み具合（0〜100）。行動マス以外は null */
  progress: number | null
  /** 要素・目標マスに出す達成状況（例: 「3/8」）。なければ null */
  badge: string | null
  onChange: (value: string) => void
  onSelect: () => void
  onProgress: (value: number) => void
}

/**
 * マスの文字が収まるようにフォントを縮める。
 * 最小サイズでも収まらないときは data-overflow を付け、入力中はスクロールで全文を見られるようにする。
 */
function useFitText(ref: React.RefObject<HTMLTextAreaElement | null>, value: string) {
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    function fit() {
      if (!el) return
      el.style.fontSize = ''
      const base = parseFloat(getComputedStyle(el).fontSize) || 14
      const { size, overflow } = fitFontSize(base, (px) => {
        el.style.fontSize = `${px}px`
        return el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth + 1
      })
      el.style.fontSize = size === base ? '' : `${size}px`
      if (overflow) el.dataset.overflow = 'true'
      else delete el.dataset.overflow
      // 入力していないマスは、いつも文字の先頭から見せる
      if (document.activeElement !== el) el.scrollTop = 0
    }
    fit()
    // 画面幅や全体／拡大表示の切り替えでマスの大きさが変わったら測り直す
    const observer = new ResizeObserver(fit)
    observer.observe(el)
    return () => observer.disconnect()
  }, [ref, value])
}

export function Cell({ block, cell, value, color, selected, progress, badge, onChange, onSelect, onProgress }: Props) {
  const ref = useRef<HTMLTextAreaElement>(null)
  useFitText(ref, value)
  const role = cellRole(block, cell)
  const hasText = value.trim() !== ''
  const level = progress !== null && hasText ? progress : null
  const done = level === 100
  const className = ['cell', `cell--${role}`, selected ? 'is-selected' : '', color ? 'has-color' : '', done ? 'is-done' : '']
    .filter(Boolean)
    .join(' ')
  const label = `ブロック${block + 1} マス${cell + 1}`
  const stateLabel = level === null ? '' : `${PROGRESS_LABELS[level]}${level > 0 && level < 100 ? ` ${level}%` : ''}`
  return (
    <div
      className={['cell-wrap', badge ? 'has-badge' : '', level !== null ? `p-${level}` : ''].filter(Boolean).join(' ')}
      style={level !== null ? ({ '--p': `${level}%` } as React.CSSProperties) : undefined}
    >
      <textarea
        ref={ref}
        className={className}
        style={color ? { backgroundColor: color } : undefined}
        value={value}
        placeholder={placeholderFor(block, cell)}
        aria-label={level !== null ? `${label}（${stateLabel}）` : label}
        // マスに収まりきらない長い文字は、マウスを乗せると全文が見られる
        title={hasText ? value : undefined}
        rows={1}
        onChange={(e) => onChange(e.target.value)}
        onFocus={onSelect}
        onBlur={(e) => {
          e.currentTarget.scrollTop = 0
        }}
      />
      {level !== null && (
        <>
          <button
            type="button"
            className="cell-check"
            aria-label={`「${value.trim()}」の進み具合: ${stateLabel}。押すと「${PROGRESS_LABELS[nextProgress(level)]}」にする`}
            title={`${stateLabel}（押すと「${PROGRESS_LABELS[nextProgress(level)]}」）`}
            onClick={() => {
              onSelect()
              onProgress(nextProgress(level))
            }}
          >
            {done ? '✓' : ''}
          </button>
          {level > 0 && <span className="cell-meter" aria-hidden="true" />}
        </>
      )}
      {badge && (
        <span className="cell-badge" aria-hidden="true">
          {badge}
        </span>
      )}
    </div>
  )
}
