'use client'

import { useTranslations } from 'next-intl'
import { RouteError } from '@/components/portal/RouteError'

export default function EditOperatorPlanError({ reset }: { error: Error; reset: () => void }) {
  const t = useTranslations('operatorPlans')
  const tCrumbs = useTranslations('portal.breadcrumbs')
  return (
    <RouteError
      reset={reset}
      title={t('list.title')}
      crumbs={[
        { label: t('list.title'), href: '/admin/operator-plans' },
        { label: tCrumbs('unavailable') },
      ]}
    />
  )
}
