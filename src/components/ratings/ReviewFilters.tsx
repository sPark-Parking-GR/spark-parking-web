'use client'

import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useTransition } from 'react'
import { useTranslations } from 'next-intl'
import { Spinner } from '@/components/Spinner'
import { Toolbar } from '@/components/portal/Toolbar'

const STARS = [5, 4, 3, 2, 1]

/** Rating and "has a comment" filters for the review list; any change returns to the newest page. */
export function ReviewFilters() {
  const t = useTranslations('ratings.filters')
  const pathname = usePathname()
  const router = useRouter()
  const searchParams = useSearchParams()
  const [pending, startTransition] = useTransition()

  const update = (key: string, value: string | null) => {
    const params = new URLSearchParams(searchParams)
    if (value) params.set(key, value)
    else params.delete(key)
    params.delete('cursor')
    const qs = params.toString()
    startTransition(() => router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }))
  }

  return (
    <Toolbar>
      <select
        className="pt-select"
        aria-label={t('rating')}
        aria-busy={pending ? true : undefined}
        value={searchParams.get('rating') ?? ''}
        onChange={(e) => update('rating', e.target.value || null)}
      >
        <option value="">{t('allRatings')}</option>
        {STARS.map((stars) => (
          <option key={stars} value={stars}>
            {t('stars', { count: stars })}
          </option>
        ))}
      </select>
      <label className="pt-check">
        <input
          type="checkbox"
          checked={searchParams.get('comment') === '1'}
          onChange={(e) => update('comment', e.target.checked ? '1' : null)}
        />
        {t('withComment')}
      </label>
      {pending ? <Spinner size={15} /> : null}
    </Toolbar>
  )
}
