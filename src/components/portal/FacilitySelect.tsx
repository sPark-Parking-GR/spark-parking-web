'use client'

import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useTransition } from 'react'
import { Spinner } from '@/components/Spinner'
import { Toolbar } from '@/components/portal/Toolbar'

interface Props {
  facilities: ReadonlyArray<{ id: string; name: string }>
  selectedId: string
  label: string
  /** A leading choice that stands for every car park together, e.g. a portfolio view. */
  allOption?: { id: string; label: string }
  /** Query parameters that only make sense for one car park and are dropped on a switch. */
  resetParams?: readonly string[]
}

/** Picks which of the operator's car parks a page is about, keeping the rest of its query. */
export function FacilitySelect({
  facilities,
  selectedId,
  label,
  allOption,
  resetParams = [],
}: Props) {
  const pathname = usePathname()
  const router = useRouter()
  const searchParams = useSearchParams()
  const [pending, startTransition] = useTransition()

  const select = (id: string) => {
    const params = new URLSearchParams(searchParams)
    params.set('facilityId', id)
    for (const key of resetParams) params.delete(key)
    startTransition(() => router.replace(`${pathname}?${params}`, { scroll: false }))
  }

  return (
    <Toolbar>
      <select
        className="pt-select"
        aria-label={label}
        aria-busy={pending ? true : undefined}
        value={selectedId}
        onChange={(e) => select(e.target.value)}
      >
        {allOption ? <option value={allOption.id}>{allOption.label}</option> : null}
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
