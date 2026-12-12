'use client'

import { useTranslations } from 'next-intl'
import { RouteError } from '@/components/portal/RouteError'

export default function EditDriverPlanError({ reset }: { error: Error; reset: () => void }) {
  const t = useTranslations('driverPlans')
  const tCrumbs = useTranslations('portal.breadcrumbs')
  return (
    <RouteError
      reset={reset}
      title={t('list.title')}
      crumbs={[
        { label: t('list.title'), href: '/admin/driver-plans' },
        { label: tCrumbs('unavailable') },
      ]}
    />
  )
}
