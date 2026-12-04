'use client'

import { useTranslations } from 'next-intl'
import { RouteError } from '@/components/portal/RouteError'

export default function FacilityDetailError({ reset }: { error: Error; reset: () => void }) {
  const t = useTranslations('facilities')
  const tCrumbs = useTranslations('portal.breadcrumbs')

  return (
    <RouteError
      reset={reset}
      title={t('list.title')}
      crumbs={[
        { label: t('list.title'), href: '/dashboard/facilities' },
        { label: tCrumbs('unavailable') },
      ]}
    />
  )
}
