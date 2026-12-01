'use client'

import { RefreshCw } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { useEffect, useOptimistic, useRef, useState } from 'react'
import { Segmented } from '@/components/portal/Segmented'
import { RANGE_PRESETS } from '@/lib/date-range'
import type { RangePreset } from '@/lib/date-range'
import { useDashboardTransition } from './useRouterRefresh'

interface Props {
  active: RangePreset
  hrefs: Record<RangePreset, string>
  showPeriods: boolean
}

/** The page head's actions: period picker, "updated" status and refresh. Render inside `PageHeader`. */
export function PeriodControl({ active, hrefs, showPeriods }: Props) {
  const t = useTranslations('dashboardStates')
  const tRange = useTranslations('dateRange')
  const router = useRouter()
  const [pending, startTransition] = useDashboardTransition()
  const [optimistic, setOptimistic] = useOptimistic(active)
  const [announce, setAnnounce] = useState('')
  const wasPending = useRef(false)

  useEffect(() => {
    if (pending) {
      wasPending.current = true
      setAnnounce(t('loadingAnnounce'))
    } else if (wasPending.current) {
      wasPending.current = false
      setAnnounce(t('loadedAnnounce'))
    }
  }, [pending, t])

  const select = (preset: RangePreset) =>
    startTransition(() => {
      setOptimistic(preset)
      router.push(hrefs[preset])
    })

  const refresh = () => startTransition(() => router.refresh())

  return (
    <>
      {showPeriods ? (
        <Segmented
          label={tRange('ariaLabel')}
          value={optimistic}
          options={RANGE_PRESETS.map((preset) => ({
            value: preset,
            label: tRange(`presets.${preset}`),
          }))}
          onChange={select}
        />
      ) : null}
      <div className="pt-refresh">
        <span className="pt-refresh__text">{pending ? t('updating') : t('updated')}</span>
        <button
          type="button"
          className="pt-ibtn"
          aria-label={t('refresh')}
          aria-busy={pending}
          data-tooltip={t('refresh')}
          data-tooltip-pos="bottom"
          onClick={refresh}
        >
          <RefreshCw size={18} strokeWidth={1.8} aria-hidden="true" />
        </button>
      </div>
      <div className="pt-sr" aria-live="polite" role="status">
        {announce}
      </div>
    </>
  )
}
