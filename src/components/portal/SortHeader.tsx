'use client'

import { ChevronDown, ChevronUp, ChevronsUpDown } from 'lucide-react'
import type { ReactNode } from 'react'
import { DEFAULT_SORT_PARAMS } from './sort'
import type { SortDir, SortParams, SortState } from './sort'
import { useUrlSort } from './useUrlSort'

interface Props {
  /** Every sortable column key of the table; params naming anything else are ignored. */
  keys: readonly string[]
  sortKey: string
  fallback?: SortState
  firstDir?: SortDir
  params?: SortParams
  /** The page sorts before paging, so a change must refetch rather than reorder in place. */
  refetch?: boolean
  /** Right-align a numeric column's head along with its cells. */
  align?: 'end'
  children: ReactNode
}

/** `<th>` whose label is a button cycling the table's URL-held sort. */
export function SortHeader({
  keys,
  sortKey,
  fallback,
  firstDir = 'asc',
  params = DEFAULT_SORT_PARAMS,
  refetch,
  align,
  children,
}: Props) {
  const { active, pending, toggle } = useUrlSort(keys, fallback ?? null, params, refetch)
  const dir = active?.key === sortKey ? active.dir : null
  const Icon = dir === 'asc' ? ChevronUp : dir === 'desc' ? ChevronDown : ChevronsUpDown

  return (
    <th
      scope="col"
      className={align === 'end' ? 'pt-r' : undefined}
      aria-sort={dir === 'asc' ? 'ascending' : dir === 'desc' ? 'descending' : undefined}
    >
      <button
        type="button"
        className="pt-sort"
        data-active={dir ? true : undefined}
        aria-busy={pending ? true : undefined}
        onClick={() => toggle(sortKey, firstDir)}
      >
        {children}
        <Icon size={13} strokeWidth={2.4} aria-hidden="true" />
      </button>
    </th>
  )
}
