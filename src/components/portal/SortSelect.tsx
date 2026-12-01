'use client'

import { useTranslations } from 'next-intl'
import { DEFAULT_SORT_PARAMS, parseSort } from './sort'
import type { SortParams, SortState } from './sort'
import { useUrlSort } from './useUrlSort'

interface Props {
  keys: readonly string[]
  options: readonly { key: string; label: string }[]
  fallback?: SortState
  params?: SortParams
  /** The page sorts before paging, so a change must refetch rather than reorder in place. */
  refetch?: boolean
}

const NONE = ''

/** Phone stand-in for the column heads, which stacked rows hide: one select of column + direction. */
export function SortSelect({
  keys,
  options,
  fallback,
  params = DEFAULT_SORT_PARAMS,
  refetch,
}: Props) {
  const t = useTranslations('portal.sort')
  const { active, pending, apply } = useUrlSort(keys, fallback ?? null, params, refetch)

  return (
    <div className="pt-sortbar">
      <select
        className="pt-select"
        aria-label={t('by')}
        aria-busy={pending ? true : undefined}
        value={active ? `${active.key}:${active.dir}` : NONE}
        onChange={(e) => {
          const [key, dir] = e.target.value.split(':')
          apply(parseSort(key, dir, keys))
        }}
      >
        {fallback ? null : <option value={NONE}>{t('default')}</option>}
        {options.flatMap(({ key, label }) => [
          <option key={`${key}:asc`} value={`${key}:asc`}>
            {t('ascending', { column: label })}
          </option>,
          <option key={`${key}:desc`} value={`${key}:desc`}>
            {t('descending', { column: label })}
          </option>,
        ])}
      </select>
    </div>
  )
}
