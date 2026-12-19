import {
  CENTER,
  INDICES,
  blockProgress,
  cellRole,
  chartProgress,
  getCell,
  getColor,
  getProgress,
  progressPercent,
  resolveCell,
  type Chart,
} from '../lib/chart'
import { Cell } from './Cell'

export type CellPos = { block: number; cell: number }

type Props = {
  chart: Chart
  onCellChange: (block: number, cell: number, value: string) => void
  onProgress: (block: number, cell: number, value: number) => void
  /** 指定すると、そのブロックだけを大きく表示する */
  focusBlock: number | null
  selected: CellPos | null
  onSelect: (pos: CellPos) => void
}

function samePlace(a: CellPos | null, block: number, cell: number): boolean {
  if (!a) return false
  const [ab, ac] = resolveCell(a.block, a.cell)
  const [bb, bc] = resolveCell(block, cell)
  return ab === bb && ac === bc
}

/** 要素マスにはその要素の達成率、目標マスには全体の達成率を出す（行動がまだなければ出さない） */
function badgeFor(chart: Chart, block: number, cell: number): string | null {
  const role = cellRole(block, cell)
  if (role === 'goal') {
    const p = chartProgress(chart)
    return p.total ? `${progressPercent(p)}%` : null
  }
  if (role === 'element') {
    const p = blockProgress(chart, block === CENTER ? cell : block)
    return p.total ? `${progressPercent(p)}%` : null
  }
  return null
}

export function MandalaGrid({ chart, onCellChange, onProgress, focusBlock, selected, onSelect }: Props) {
  const blocks = focusBlock === null ? INDICES : [focusBlock]
  return (
    <div className={focusBlock === null ? 'grid grid--all' : 'grid grid--focus'}>
      {blocks.map((block) => (
        <div key={block} className={block === CENTER ? 'block block--center' : 'block'}>
          {INDICES.map((cell) => (
            <Cell
              key={cell}
              block={block}
              cell={cell}
              value={getCell(chart, block, cell)}
              color={getColor(chart, block, cell)}
              selected={samePlace(selected, block, cell)}
              progress={cellRole(block, cell) === 'action' ? getProgress(chart, block, cell) : null}
              badge={badgeFor(chart, block, cell)}
              onChange={(v) => onCellChange(block, cell, v)}
              onSelect={() => onSelect({ block, cell })}
              onProgress={(v) => onProgress(block, cell, v)}
            />
          ))}
        </div>
      ))}
    </div>
  )
}
