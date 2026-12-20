import {
  CENTER,
  INDICES,
  cellRole,
  getCell,
  getColor,
  getProgress,
  resolveCell,
  type Chart,
} from '../lib/chart'
import { Cell } from './Cell'

export type CellPos = { block: number; cell: number }

type Props = {
  chart: Chart
  onCellChange: (block: number, cell: number, value: string) => void
  /** 進捗モードなら行動マスに進み具合を出す */
  showProgress: boolean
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

export function MandalaGrid({ chart, onCellChange, showProgress, onProgress, focusBlock, selected, onSelect }: Props) {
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
              progress={showProgress && cellRole(block, cell) === 'action' ? getProgress(chart, block, cell) : null}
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
