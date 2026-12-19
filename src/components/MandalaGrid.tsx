import {
  CENTER,
  INDICES,
  blockProgress,
  cellRole,
  chartProgress,
  getCell,
  getColor,
  isDone,
  progressPercent,
  resolveCell,
  type Chart,
} from '../lib/chart'
import { Cell } from './Cell'

export type CellPos = { block: number; cell: number }

type Props = {
  chart: Chart
  onCellChange: (block: number, cell: number, value: string) => void
  onToggleDone: (block: number, cell: number) => void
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

/** 要素マスには「達成数/行動数」、目標マスには全体の達成率を出す（行動がまだなければ出さない） */
function badgeFor(chart: Chart, block: number, cell: number): string | null {
  const role = cellRole(block, cell)
  if (role === 'goal') {
    const p = chartProgress(chart)
    return p.total ? `${progressPercent(p)}%` : null
  }
  if (role === 'element') {
    const p = blockProgress(chart, block === CENTER ? cell : block)
    return p.total ? `${p.done}/${p.total}` : null
  }
  return null
}

export function MandalaGrid({ chart, onCellChange, onToggleDone, focusBlock, selected, onSelect }: Props) {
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
              done={cellRole(block, cell) === 'action' ? isDone(chart, block, cell) : null}
              badge={badgeFor(chart, block, cell)}
              onChange={(v) => onCellChange(block, cell, v)}
              onSelect={() => onSelect({ block, cell })}
              onToggleDone={() => onToggleDone(block, cell)}
            />
          ))}
        </div>
      ))}
    </div>
  )
}
