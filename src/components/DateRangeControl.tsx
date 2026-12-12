'use client'

import { useOptimistic, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { LoadingFlag } from '@/components/portal/LoadingFlag'
import { Segmented } from '@/components/portal/Segmented'
import { RANGE_PRESETS } from '@/lib/date-range'
import type { RangePreset } from '@/lib/date-range'

interface Props {
  active: RangePreset
  hrefs: Record<RangePreset, string>
}

export function DateRangeControl({ active, hrefs }: Props) {
  const t = useTranslations('dateRange')
  const tPortal = useTranslations('portal')
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [optimistic, setOptimistic] = useOptimistic(active)

  const options = RANGE_PRESETS.map((preset) => ({ value: preset, label: t(`presets.${preset}`) }))

  return (
    <>
      <Segmented
        label={t('ariaLabel')}
        options={options}
        value={optimistic}
        onChange={(preset) =>
          startTransition(() => {
            setOptimistic(preset)
            router.push(hrefs[preset])
          })
        }
      />
      {pending ? <LoadingFlag /> : null}
      <span className="pt-sr" role="status">
        {pending ? tPortal('loading') : ''}
      </span>
    </>
  )
}
