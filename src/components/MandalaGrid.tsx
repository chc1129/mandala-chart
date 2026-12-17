import { CENTER, INDICES, getCell, getColor, resolveCell, type Chart, type Direction } from '../lib/chart'
import { Cell } from './Cell'

export type CellPos = { block: number; cell: number }

type Props = {
  chart: Chart
  onCellChange: (block: number, cell: number, value: string) => void
  /** 指定すると、そのブロックだけを大きく表示する */
  focusBlock: number | null
  selected: CellPos | null
  onSelect: (pos: CellPos) => void
  /** 矢印キーでマス (block, cell) から dir の方向へ移る */
  onMove: (block: number, cell: number, dir: Direction) => void
}

function samePlace(a: CellPos | null, block: number, cell: number): boolean {
  if (!a) return false
  const [ab, ac] = resolveCell(a.block, a.cell)
  const [bb, bc] = resolveCell(block, cell)
  return ab === bb && ac === bc
}

export function MandalaGrid({ chart, onCellChange, focusBlock, selected, onSelect, onMove }: Props) {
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
              onChange={(v) => onCellChange(block, cell, v)}
              onSelect={() => onSelect({ block, cell })}
              onMove={(dir) => onMove(block, cell, dir)}
            />
          ))}
        </div>
      ))}
    </div>
  )
}
