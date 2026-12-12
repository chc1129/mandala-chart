import { cellRole, placeholderFor } from '../lib/chart'

type Props = {
  block: number
  cell: number
  value: string
  onChange: (value: string) => void
}

export function Cell({ block, cell, value, onChange }: Props) {
  const role = cellRole(block, cell)
  return (
    <textarea
      className={`cell cell--${role}`}
      value={value}
      placeholder={placeholderFor(block, cell)}
      aria-label={`ブロック${block + 1} マス${cell + 1}`}
      rows={1}
      onChange={(e) => onChange(e.target.value)}
    />
  )
}
