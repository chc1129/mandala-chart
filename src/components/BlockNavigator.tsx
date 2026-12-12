import { CENTER, INDICES, elementNumber } from '../lib/chart'

type Props = {
  focusBlock: number | null
  onSelect: (block: number | null) => void
}

/** 全体表示と、1 ブロック拡大表示を切り替えるミニマップ */
export function BlockNavigator({ focusBlock, onSelect }: Props) {
  return (
    <nav className="navigator" aria-label="表示するブロック">
      <button
        type="button"
        className={focusBlock === null ? 'nav-all is-active' : 'nav-all'}
        onClick={() => onSelect(null)}
      >
        全体
      </button>
      <div className="nav-map">
        {INDICES.map((b) => (
          <button
            key={b}
            type="button"
            className={focusBlock === b ? 'nav-block is-active' : 'nav-block'}
            aria-label={b === CENTER ? '中央ブロック' : `要素${elementNumber(b)}のブロック`}
            onClick={() => onSelect(b)}
          >
            {b === CENTER ? '★' : elementNumber(b)}
          </button>
        ))}
      </div>
    </nav>
  )
}
