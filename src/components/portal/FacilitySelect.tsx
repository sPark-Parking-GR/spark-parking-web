'use client'

import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useTransition } from 'react'
import { useTranslations } from 'next-intl'
import { Spinner } from '@/components/Spinner'
import { Toolbar } from '@/components/portal/Toolbar'

interface Props {
  facilities: ReadonlyArray<{ id: string; name: string }>
  selectedId: string
}

/** Picks which of the operator's car parks the ratings page is about; resets the list filters. */
export function RatingsFacilitySelect({ facilities, selectedId }: Props) {
  const t = useTranslations('ratings')
  const pathname = usePathname()
  const router = useRouter()
  const searchParams = useSearchParams()
  const [pending, startTransition] = useTransition()

  const select = (id: string) => {
    const params = new URLSearchParams(searchParams)
    params.set('facilityId', id)
    for (const key of ['cursor', 'rating', 'comment']) params.delete(key)
    startTransition(() => router.replace(`${pathname}?${params}`, { scroll: false }))
  }

  return (
    <Toolbar>
      <select
        className="pt-select"
        aria-label={t('facility')}
        aria-busy={pending ? true : undefined}
        value={selectedId}
        onChange={(e) => select(e.target.value)}
      >
        {facilities.map((f) => (
          <option key={f.id} value={f.id}>
            {f.name}
          </option>
        ))}
      </select>
      {pending ? <Spinner size={15} /> : null}
    </Toolbar>
  )
}
