import { useEffect, useRef } from 'react'
import { TEMPLATES, type ChartTemplate, type TemplateKind } from '../lib/templates'

type Props = {
  open: boolean
  onClose: () => void
  onPick: (template: ChartTemplate) => void
}

const SECTIONS: { kind: TemplateKind; title: string; note: string }[] = [
  { kind: 'example', title: '記入例', note: '目標から行動まで全部書いてある見本です。そのまま書き換えて使えます。' },
  { kind: 'template', title: 'テンプレート', note: 'テーマに合った 8 つの要素だけが入っています。目標と行動を書き足してください。' },
]

/** 中央ブロック（目標と 8 つの要素）の小さな見本 */
function Preview({ template }: { template: ChartTemplate }) {
  const cells = [...template.elements.slice(0, 4), '目標', ...template.elements.slice(4)]
  return (
    <div className="template-preview" aria-hidden="true">
      {cells.map((text, i) => (
        <span key={i} className={i === 4 ? 'is-goal' : undefined}>
          {text}
        </span>
      ))}
    </div>
  )
}

/** 記入例・テンプレートを選んで新しいチャートを作るポップアップ */
export function TemplateDialog({ open, onClose, onPick }: Props) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      className="progress-dialog template-dialog"
      aria-labelledby="template-dialog-title"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="progress-dialog-body">
        <div className="progress-dialog-head">
          <h2 id="template-dialog-title">記入例・テンプレート</h2>
          <button type="button" className="dialog-close" onClick={onClose} aria-label="閉じる">
            ×
          </button>
        </div>
        <p className="template-lead">選ぶと新しいチャートとして追加します。今のチャートが空のときは、そこに入れます。</p>
        {SECTIONS.map((section) => (
          <section key={section.kind} className="template-section">
            <h3 className="progress-subtitle">{section.title}</h3>
            <p className="template-note">{section.note}</p>
            <ul className="template-list">
              {TEMPLATES.filter((t) => t.kind === section.kind).map((t) => (
                <li key={t.id}>
                  <button type="button" className="template-card" onClick={() => onPick(t)}>
                    <Preview template={t} />
                    <span className="template-text">
                      <span className="template-title">{t.title}</span>
                      <span className="template-desc">{t.description}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </dialog>
  )
}
