import Link from 'next/link'
import type { ReactNode } from 'react'

export interface TabItem {
  href: string
  label: string
  active: boolean
  count?: number
  icon?: ReactNode
}

/**
 * Link tabs for URL state (status filters, record sections). `line` is the underlined style
 * for sections of one record; the default pill style is for filters.
 */
export function Tabs({
  label,
  items,
  line,
}: {
  label: string
  items: readonly TabItem[]
  line?: boolean
}) {
  return (
    <nav className={`pt-tabs${line ? ' pt-tabs--line' : ''}`} aria-label={label}>
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className="pt-tab"
          aria-current={item.active ? 'page' : undefined}
          scroll={false}
        >
          {item.icon}
          {item.label}
          {item.count === undefined ? null : (
            <>
              {' '}
              <span className="pt-badge">{item.count}</span>
            </>
          )}
        </Link>
      ))}
    </nav>
  )
}
