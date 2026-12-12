import type { ReactNode } from 'react'

export interface KeyValueItem {
  label: string
  value: ReactNode
  /** Spans the full row (addresses, notes). */
  wide?: boolean
}

/** Label/value pairs for detail pages; auto-fills columns unless `columns` is fixed. */
export function KeyValueGrid({
  items,
  columns,
}: {
  items: readonly KeyValueItem[]
  columns?: 2 | 3
}) {
  return (
    <dl className={`pt-kv${columns ? ` pt-kv--${columns}` : ''}`}>
      {items.map((item) => (
        <div key={item.label} className={`pt-kv__item${item.wide ? ' pt-kv__item--wide' : ''}`}>
          <dt>{item.label}</dt>
          <dd>{item.value}</dd>
        </div>
      ))}
    </dl>
  )
}
