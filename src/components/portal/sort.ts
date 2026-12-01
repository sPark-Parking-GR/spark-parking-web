export type SortDir = 'asc' | 'desc'

export interface SortState {
  key: string
  dir: SortDir
}

export type SortValue = string | number | null

/** Names of the two URL search params a table's sort lives in. */
export interface SortParams {
  sort: string
  dir: string
}

export const DEFAULT_SORT_PARAMS: SortParams = { sort: 'sort', dir: 'dir' }

export function parseSort(
  key: string | null | undefined,
  dir: string | null | undefined,
  allowed: readonly string[],
): SortState | null {
  if (!key || !allowed.includes(key)) return null
  return { key, dir: dir === 'desc' ? 'desc' : 'asc' }
}

export function sameSort(a: SortState | null, b: SortState | null): boolean {
  return a?.key === b?.key && a?.dir === b?.dir
}

/**
 * The state a header click moves to. A new column starts at `firstDir`; the same column flips.
 * `null` means "drop the params": the flip landed back on the default order, or, with no
 * default, the column has been through both directions.
 */
export function nextSort(
  current: SortState | null,
  key: string,
  firstDir: SortDir,
  fallback: SortState | null,
): SortState | null {
  if (!current || current.key !== key) return { key, dir: firstDir }
  if (!fallback && current.dir !== firstDir) return null
  const flipped: SortState = { key, dir: current.dir === 'asc' ? 'desc' : 'asc' }
  return sameSort(flipped, fallback) ? null : flipped
}

function compare(a: string | number, b: string | number): number {
  if (typeof a === 'number' && typeof b === 'number') return a - b
  return String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' })
}

/** Stable sort; rows without a value stay last in either direction. */
export function sortRows<T>(rows: readonly T[], value: (row: T) => SortValue, dir: SortDir): T[] {
  const sign = dir === 'asc' ? 1 : -1
  return rows
    .map((row, index) => ({ row, index, v: value(row) }))
    .sort((a, b) => {
      if (a.v === null || b.v === null) {
        if (a.v === b.v) return a.index - b.index
        return a.v === null ? 1 : -1
      }
      return sign * compare(a.v, b.v) || a.index - b.index
    })
    .map((entry) => entry.row)
}
