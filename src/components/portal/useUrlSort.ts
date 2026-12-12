'use client'

import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useTransition } from 'react'
import { DEFAULT_SORT_PARAMS, nextSort, parseSort, sameSort } from './sort'
import type { SortDir, SortParams, SortState } from './sort'

/**
 * A table's sort, kept in the URL next to the filters. `fallback` is the order the rows
 * already arrive in: it reads as the active sort while the params are absent, and choosing it
 * again removes them. Any change also drops `skip`, since page 3 of another order is not page 3.
 */
export function useUrlSort(
  keys: readonly string[],
  fallback: SortState | null,
  params: SortParams = DEFAULT_SORT_PARAMS,
  refetch = false,
) {
  const pathname = usePathname()
  const router = useRouter()
  const searchParams = useSearchParams()
  const [pending, startTransition] = useTransition()

  const explicit = parseSort(searchParams.get(params.sort), searchParams.get(params.dir), keys)
  const active = explicit ?? fallback

  const apply = (next: SortState | null) => {
    const target = sameSort(next, fallback) ? null : next
    const query = new URLSearchParams(searchParams)
    if (target) {
      query.set(params.sort, target.key)
      query.set(params.dir, target.dir)
    } else {
      query.delete(params.sort)
      query.delete(params.dir)
    }
    query.delete('skip')
    const qs = query.toString()
    const href = qs ? `${pathname}?${qs}` : pathname
    // Rows the browser sorts itself need no server round trip: Next syncs useSearchParams with
    // history.replaceState, so the reorder is instant. A page that sorts before paging must refetch.
    if (refetch) startTransition(() => router.replace(href, { scroll: false }))
    else window.history.replaceState(null, '', href)
  }

  const toggle = (key: string, firstDir: SortDir) =>
    apply(nextSort(active, key, firstDir, fallback))

  return { active, explicit, pending, apply, toggle }
}
