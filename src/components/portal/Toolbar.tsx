import type { ReactNode } from 'react'

/** Row above a list: search, filters, view toggle, then the result count pushed right. */
export function Toolbar({ children, count }: { children?: ReactNode; count?: ReactNode }) {
  return (
    <div className="pt-toolbar">
      {children}
      {count === undefined ? null : <span className="pt-count">{count}</span>}
    </div>
  )
}
