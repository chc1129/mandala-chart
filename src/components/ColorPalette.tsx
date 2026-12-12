import { PALETTE } from '../lib/chart'

type Props = {
  current: string | null
  onPick: (color: string) => void
}

/** 選択中のマスの背景色を選ぶ */
export function ColorPalette({ current, onPick }: Props) {
  const disabled = current === null
  return (
    <div className="palette" role="group" aria-label="背景色">
      <span className="palette-label">{disabled ? 'マスを選ぶと色を付けられます' : '背景色'}</span>
      <div className="palette-swatches">
        {PALETTE.map((color) => (
          <button
            key={color || 'default'}
            type="button"
            className={[
              'swatch',
              color === '' ? 'swatch--default' : '',
              current === color ? 'is-active' : '',
            ]
              .filter(Boolean)
              .join(' ')}
            style={color ? { backgroundColor: color } : undefined}
            aria-label={color === '' ? '既定の色に戻す' : `背景色 ${color}`}
            aria-pressed={current === color}
            disabled={disabled}
            // マスのフォーカスを外さずに色を変えられるようにする
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => onPick(color)}
          />
        ))}
      </div>
    </div>
  )
}
