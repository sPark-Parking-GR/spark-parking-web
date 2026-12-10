import { Children } from 'react'
import type { ReactNode } from 'react'

/**
 * Cards of uneven height in two columns that each stack tightly, so a short card never leaves
 * a hole beside a tall one. Items alternate left, right in source order; on a narrow screen the
 * columns dissolve and `order` restores that source order in a single column.
 */
export function FlowColumns({ children }: { children: ReactNode }) {
  const items = Children.toArray(children)
  const column = (side: 0 | 1) => (
    <div className="pt-flow__col">
      {items.map((item, i) =>
        i % 2 === side ? (
          <div key={i} className="pt-flow__item" style={{ order: i }}>
            {item}
          </div>
        ) : null,
      )}
    </div>
  )
  return (
    <div className="pt-flow">
      {column(0)}
      {column(1)}
    </div>
  )
}
