import { cellRole, placeholderFor } from '../lib/chart'

type Props = {
  block: number
  cell: number
  value: string
  color: string
  selected: boolean
  onChange: (value: string) => void
  onSelect: () => void
}

export function Cell({ block, cell, value, color, selected, onChange, onSelect }: Props) {
  const role = cellRole(block, cell)
  const className = ['cell', `cell--${role}`, selected ? 'is-selected' : ''].filter(Boolean).join(' ')
  return (
    <textarea
      className={className}
      style={color ? { backgroundColor: color } : undefined}
      value={value}
      placeholder={placeholderFor(block, cell)}
      aria-label={`ブロック${block + 1} マス${cell + 1}`}
      rows={1}
      onChange={(e) => onChange(e.target.value)}
      onFocus={onSelect}
    />
  )
}
