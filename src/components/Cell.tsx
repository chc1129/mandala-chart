import { useLayoutEffect, useRef } from 'react'
import { cellRole, placeholderFor, type Direction } from '../lib/chart'
import { fitFontSize } from '../lib/fit'
import { arrowMove } from '../lib/keys'

type Props = {
  block: number
  cell: number
  value: string
  color: string
  selected: boolean
  onChange: (value: string) => void
  onSelect: () => void
  /** 矢印キーでとなりのマスへ移るとき */
  onMove: (dir: Direction) => void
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

export function Cell({ block, cell, value, color, selected, onChange, onSelect, onMove }: Props) {
  const ref = useRef<HTMLTextAreaElement>(null)
  useFitText(ref, value)
  const role = cellRole(block, cell)
  const className = ['cell', `cell--${role}`, selected ? 'is-selected' : ''].filter(Boolean).join(' ')
  return (
    <textarea
      ref={ref}
      className={className}
      data-block={block}
      data-cell={cell}
      style={color ? { backgroundColor: color } : undefined}
      value={value}
      placeholder={placeholderFor(block, cell)}
      aria-label={`ブロック${block + 1} マス${cell + 1}`}
      // マスに収まりきらない長い文字は、マウスを乗せると全文が見られる
      title={value.trim() ? value : undefined}
      rows={1}
      onChange={(e) => onChange(e.target.value)}
      onFocus={onSelect}
      onKeyDown={(e) => {
        const el = e.currentTarget
        const dir = arrowMove(e.nativeEvent, el.value, el.selectionStart, el.selectionEnd)
        if (!dir) return
        e.preventDefault()
        onMove(dir)
      }}
      onBlur={(e) => {
        e.currentTarget.scrollTop = 0
      }}
    />
  )
}
