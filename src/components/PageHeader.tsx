import type { ReactNode } from 'react'
import { Breadcrumbs } from './portal/Breadcrumbs'
import type { Crumbs } from './portal/Breadcrumbs'

/** A short list is plain to see; the total only earns a place beside the title past this many. */
const COUNT_SHOWN_ABOVE = 3

export function PageHeader({
  title,
  description,
  actions,
  titleAccessory,
  crumbs,
  count,
}: {
  title: string
  description?: string
  actions?: ReactNode
  titleAccessory?: ReactNode
  /** Record pages: the trail above the title, ending with this page; also the phone back link. */
  crumbs?: Crumbs
  /** Total rows of the list below. Shown faintly beside the title, and only above three. */
  count?: number
}) {
  return (
    <header className="pt-phead">
      <div className="pt-phead__text">
        {crumbs ? <Breadcrumbs crumbs={crumbs} /> : null}
        <div className="pt-phead__title">
          {title ? (
            <h1>
              {title}
              {count !== undefined && count > COUNT_SHOWN_ABOVE ? (
                <span className="pt-phead__count">{count}</span>
              ) : null}
            </h1>
          ) : null}
          {titleAccessory}
        </div>
        {description ? <p>{description}</p> : null}
      </div>
      {actions ? <div className="pt-phead__actions">{actions}</div> : null}
    </header>
  )
}
