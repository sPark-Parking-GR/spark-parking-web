import type { ReactNode } from 'react'

/** Row above a list: search, filters, view toggle. */
export function Toolbar({ children }: { children?: ReactNode }) {
  return <div className="pt-toolbar">{children}</div>
}
