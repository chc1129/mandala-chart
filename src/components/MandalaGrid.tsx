import { CENTER, INDICES, getCell, type Chart } from '../lib/chart'
import { Cell } from './Cell'

type Props = {
  chart: Chart
  onCellChange: (block: number, cell: number, value: string) => void
  /** 指定すると、そのブロックだけを大きく表示する */
  focusBlock: number | null
}

export function MandalaGrid({ chart, onCellChange, focusBlock }: Props) {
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
              onChange={(v) => onCellChange(block, cell, v)}
            />
          ))}
        </div>
      ))}
    </div>
  )
}
