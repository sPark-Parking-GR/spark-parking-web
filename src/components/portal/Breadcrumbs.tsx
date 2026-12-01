import Link from 'next/link'
import { ArrowLeft, ChevronRight } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'

export interface CrumbLink {
  label: string
  href: string
}

export interface CrumbCurrent {
  /** A skeleton while the record's name is still loading. */
  label: ReactNode
}

/** Ancestors first, then the page itself: at least a parent and the current page. */
export type Crumbs = readonly [CrumbLink, ...CrumbLink[], CrumbCurrent]

/**
 * Where a record sits in the portal. Under 640px the trail collapses to one link to the
 * parent, which is derived from the same list so a page never passes a separate back link.
 */
export function Breadcrumbs({ crumbs }: { crumbs: Crumbs }) {
  const t = useTranslations('portal.breadcrumbs')
  const current = crumbs.at(-1) as CrumbCurrent
  const ancestors = crumbs.slice(0, -1) as CrumbLink[]
  const parent = ancestors.at(-1) as CrumbLink

  return (
    <nav className="pt-crumbs" aria-label={t('label')}>
      <ol className="pt-crumbs__list">
        {ancestors.map((crumb) => (
          <li key={crumb.href}>
            <Link href={crumb.href}>{crumb.label}</Link>
            <ChevronRight
              size={14}
              strokeWidth={1.8}
              className="pt-crumbs__sep"
              aria-hidden="true"
            />
          </li>
        ))}
        <li>
          <span aria-current="page">{current.label}</span>
        </li>
      </ol>
      <Link href={parent.href} className="pt-back pt-crumbs__back">
        <ArrowLeft size={16} strokeWidth={1.8} aria-hidden="true" />
        {parent.label}
      </Link>
    </nav>
  )
}
