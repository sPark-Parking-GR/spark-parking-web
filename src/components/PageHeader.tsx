import type { ReactNode } from 'react'
import { Breadcrumbs } from './portal/Breadcrumbs'
import type { Crumbs } from './portal/Breadcrumbs'

export function PageHeader({
  title,
  description,
  actions,
  titleAccessory,
  crumbs,
}: {
  title: string
  description?: string
  actions?: ReactNode
  titleAccessory?: ReactNode
  /** Record pages: the trail above the title, ending with this page; also the phone back link. */
  crumbs?: Crumbs
}) {
  return (
    <header className="pt-phead">
      <div className="pt-phead__text">
        {crumbs ? <Breadcrumbs crumbs={crumbs} /> : null}
        <div className="pt-phead__title">
          {title ? <h1>{title}</h1> : null}
          {titleAccessory}
        </div>
        {description ? <p>{description}</p> : null}
      </div>
      {actions ? <div className="pt-phead__actions">{actions}</div> : null}
    </header>
  )
}
