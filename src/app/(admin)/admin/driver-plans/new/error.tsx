'use client'

import { useTranslations } from 'next-intl'
import { RouteError } from '@/components/portal/RouteError'

export default function NewDriverPlanError({ reset }: { error: Error; reset: () => void }) {
  const t = useTranslations('driverPlans')
  return (
    <RouteError
      reset={reset}
      title={t('new.pageTitle')}
      description={t('new.description')}
      crumbs={[
        { label: t('list.title'), href: '/admin/driver-plans' },
        { label: t('new.pageTitle') },
      ]}
    />
  )
}
