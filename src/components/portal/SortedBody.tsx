'use client'

import { Fragment } from 'react'
import type { ReactNode } from 'react'
import { DEFAULT_SORT_PARAMS, sortRows } from './sort'
import type { SortParams, SortState, SortValue } from './sort'
import { useUrlSort } from './useUrlSort'

export interface SortableRow {
  key: string
  /** The server-rendered `<tr>`. */
  node: ReactNode
  /** Sort value per sortable column id. */
  values: Record<string, SortValue>
}

interface Props {
  rows: readonly SortableRow[]
  keys: readonly string[]
  fallback?: SortState
  params?: SortParams
}

/** `<tbody>` that reorders already-rendered rows by the URL sort. Only for the full result set. */
export function SortedBody({ rows, keys, fallback, params = DEFAULT_SORT_PARAMS }: Props) {
  const { explicit } = useUrlSort(keys, fallback ?? null, params)
  const ordered = explicit
    ? sortRows(rows, (row) => row.values[explicit.key] ?? null, explicit.dir)
    : rows

  return (
    <tbody>
      {ordered.map((row) => (
        <Fragment key={row.key}>{row.node}</Fragment>
      ))}
    </tbody>
  )
}
