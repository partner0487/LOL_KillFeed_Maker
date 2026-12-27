import type { ReactNode } from 'react'

export interface HelpRow {
  icon?: ReactNode
  name: string
  desc: string
}

/** Gold "?" button; hover or tap shows a small explanation list. */
export function Help({ title, rows }: { title: string; rows: HelpRow[] }) {
  return (
    <span className="help-wrap">
      <button type="button" className="help-btn" aria-label={title}>
        ?
      </button>
      <span className="help-pop" role="tooltip">
        <strong className="help-title">{title}</strong>
        {rows.map((r) => (
          <span key={r.name} className={r.icon ? 'help-row' : 'help-row no-icon'}>
            {r.icon && <span className="help-icon">{r.icon}</span>}
            <span>
              <b>{r.name}</b>
              <span className="muted">{r.desc}</span>
            </span>
          </span>
        ))}
      </span>
    </span>
  )
}
