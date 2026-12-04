'use client'

import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useTransition } from 'react'
import { useTranslations } from 'next-intl'
import { Spinner } from './Spinner'
import { FACILITY_REPORT_FILTERS, parseReportFilter } from '@/lib/facility-report-schema'

export function FacilityReportFilters() {
  const t = useTranslations('adminReports')
  const pathname = usePathname()
  const router = useRouter()
  const searchParams = useSearchParams()
  const [isPending, startTransition] = useTransition()

  const setStatus = (value: string) => {
    const params = new URLSearchParams(searchParams)
    if (value === 'OPEN') params.delete('status')
    else params.set('status', value)
    params.delete('skip')
    const qs = params.toString()
    startTransition(() => router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }))
  }

  return (
    <>
      <select
        className="pt-select"
        aria-label={t('filters.statusAria')}
        value={parseReportFilter(searchParams.get('status') ?? undefined)}
        onChange={(e) => setStatus(e.target.value)}
      >
        {FACILITY_REPORT_FILTERS.map((status) => (
          <option key={status} value={status}>
            {t(`filters.${status}`)}
          </option>
        ))}
      </select>
      {isPending ? <Spinner size={15} /> : null}
    </>
  )
}
