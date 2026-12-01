import type { ReactNode } from 'react'
import { CardHead } from './Card'
import type { Tone } from './tone'

interface Props {
  /** Accessible name when there is no visible title. */
  label?: string
  title?: string
  titleId?: string
  sub?: string
  icon?: ReactNode
  tone?: Tone
  actions?: ReactNode
  /** A `<table className="pt-tbl">`, or a state block when the list is empty. */
  children: ReactNode
}

/** Card holding a data table; scrolls sideways on narrow screens instead of squashing. */
export function TableCard({ label, title, titleId, sub, icon, tone, actions, children }: Props) {
  return (
    <section
      className="pt-card pt-rise"
      aria-labelledby={title ? titleId : undefined}
      aria-label={title ? undefined : label}
    >
      {title ? (
        <CardHead
          flat
          title={title}
          titleId={titleId}
          sub={sub}
          icon={icon}
          tone={tone}
          actions={actions}
        />
      ) : null}
      <div className="pt-tblwrap">{children}</div>
    </section>
  )
}
