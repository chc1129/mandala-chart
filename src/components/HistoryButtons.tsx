type Props = {
  canUndo: boolean
  canRedo: boolean
  onUndo: () => void
  onRedo: () => void
}

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)
const mod = isMac ? '⌘' : 'Ctrl+'

/** 元に戻す・やり直しボタン */
export function HistoryButtons({ canUndo, canRedo, onUndo, onRedo }: Props) {
  return (
    <div className="history" role="group" aria-label="編集の履歴">
      <button
        type="button"
        disabled={!canUndo}
        title={`元に戻す (${mod}Z)`}
        // 入力中のマスのフォーカスを外さずに操作できるようにする
        onMouseDown={(e) => e.preventDefault()}
        onClick={onUndo}
      >
        ↶ 元に戻す
      </button>
      <button
        type="button"
        disabled={!canRedo}
        title={`やり直し (${isMac ? '⌘⇧Z' : 'Ctrl+Y'})`}
        onMouseDown={(e) => e.preventDefault()}
        onClick={onRedo}
      >
        ↷ やり直し
      </button>
    </div>
  )
}
