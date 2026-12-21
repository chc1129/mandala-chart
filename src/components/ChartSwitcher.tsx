import { chartTitle, type ChartMeta } from '../lib/library'

type Props = {
  charts: ChartMeta[]
  activeId: string
  onSwitch: (id: string) => void
  onCreate: () => void
  onOpenTemplates: () => void
  onDuplicate: () => void
  onRename: (name: string) => void
  onDelete: () => void
}

/** 保存してあるチャートの切り替え・追加・複製・名前変更・削除 */
export function ChartSwitcher({ charts, activeId, onSwitch, onCreate, onOpenTemplates, onDuplicate, onRename, onDelete }: Props) {
  const active = charts.find((c) => c.id === activeId)
  return (
    <section className="charts" aria-label="チャートの切り替え">
      <div className="charts-row">
        <label className="charts-field">
          <span className="charts-label">チャート（{charts.length}）</span>
          <select value={activeId} onChange={(e) => onSwitch(e.currentTarget.value)}>
            {charts.map((c) => (
              <option key={c.id} value={c.id}>
                {chartTitle(c)}
              </option>
            ))}
          </select>
        </label>
        <label className="charts-field">
          <span className="charts-label">名前</span>
          <input
            type="text"
            value={active?.name ?? ''}
            placeholder={active?.goal.trim().split('\n')[0] || '名前を付ける'}
            maxLength={60}
            onChange={(e) => onRename(e.currentTarget.value)}
          />
        </label>
      </div>
      <div className="charts-buttons">
        <button type="button" onClick={onCreate}>
          ＋ 新しいチャート
        </button>
        <button type="button" onClick={onOpenTemplates}>
          記入例・テンプレート
        </button>
        <button type="button" onClick={onDuplicate}>
          複製
        </button>
        <button type="button" className="charts-delete" onClick={onDelete}>
          削除
        </button>
      </div>
    </section>
  )
}
