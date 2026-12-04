'use client'

import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { useOptimistic } from 'react'
import { INSIGHTS_LOCKED_MAX_DAYS, INSIGHTS_RANGE_DAYS } from '@spark/types'
import type { InsightsRangeDays } from '@spark/types'
import { useDashboardTransition } from '@/components/dashboard-overview/useRouterRefresh'
import { Segmented } from '@/components/portal/Segmented'

interface Props {
  active: InsightsRangeDays
  /** The plan lacks `insights.advanced`: only the shortest range may be chosen. */
  locked: boolean
}

export function RangeSelector({ active, locked }: Props) {
  const t = useTranslations('businessInsights.range')
  const pathname = usePathname()
  const router = useRouter()
  const searchParams = useSearchParams()
  const [, startTransition] = useDashboardTransition()
  const [optimistic, setOptimistic] = useOptimistic(active)

  const select = (value: string) => {
    const days = Number(value) as InsightsRangeDays
    if (locked && days > INSIGHTS_LOCKED_MAX_DAYS) return
    const params = new URLSearchParams(searchParams)
    params.set('days', String(days))
    startTransition(() => {
      setOptimistic(days)
      router.replace(`${pathname}?${params}`, { scroll: false })
    })
  }

  return (
    <Segmented
      label={t('label')}
      value={String(optimistic)}
      options={INSIGHTS_RANGE_DAYS.map((days) => ({
        value: String(days),
        label: t('days', { count: days }),
        disabled: locked && days > INSIGHTS_LOCKED_MAX_DAYS,
        hint: t('lockedHint'),
      }))}
      onChange={select}
    />
  )
}
