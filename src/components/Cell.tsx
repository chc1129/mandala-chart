import { useLayoutEffect, useRef } from 'react'
import { cellRole, placeholderFor } from '../lib/chart'
import { fitFontSize } from '../lib/fit'

type Props = {
  block: number
  cell: number
  value: string
  color: string
  selected: boolean
  /** 行動マスなら達成したか。行動マス以外は null */
  done: boolean | null
  /** 要素・目標マスに出す達成状況（例: 「3/8」）。なければ null */
  badge: string | null
  onChange: (value: string) => void
  onSelect: () => void
  onToggleDone: () => void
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

export function Cell({ block, cell, value, color, selected, done, badge, onChange, onSelect, onToggleDone }: Props) {
  const ref = useRef<HTMLTextAreaElement>(null)
  useFitText(ref, value)
  const role = cellRole(block, cell)
  const className = ['cell', `cell--${role}`, selected ? 'is-selected' : '', color ? 'has-color' : '', done ? 'is-done' : '']
    .filter(Boolean)
    .join(' ')
  const label = `ブロック${block + 1} マス${cell + 1}`
  const canCheck = done !== null && value.trim() !== ''
  return (
    <div className={['cell-wrap', badge ? 'has-badge' : ''].filter(Boolean).join(' ')}>
      <textarea
        ref={ref}
        className={className}
        style={color ? { backgroundColor: color } : undefined}
        value={value}
        placeholder={placeholderFor(block, cell)}
        aria-label={done ? `${label}（達成）` : label}
        // マスに収まりきらない長い文字は、マウスを乗せると全文が見られる
        title={value.trim() ? value : undefined}
        rows={1}
        onChange={(e) => onChange(e.target.value)}
        onFocus={onSelect}
        onBlur={(e) => {
          e.currentTarget.scrollTop = 0
        }}
      />
      {canCheck && (
        <button
          type="button"
          className={done ? 'cell-check is-done' : 'cell-check'}
          aria-pressed={done}
          aria-label={done ? `「${value.trim()}」を未達成に戻す` : `「${value.trim()}」を達成にする`}
          title={done ? '未達成に戻す' : '達成にする'}
          onClick={() => {
            onSelect()
            onToggleDone()
          }}
        >
          ✓
        </button>
      )}
      {badge && (
        <span className="cell-badge" aria-hidden="true">
          {badge}
        </span>
      )}
    </div>
  )
}
