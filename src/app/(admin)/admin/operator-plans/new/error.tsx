'use client'

import { useTranslations } from 'next-intl'
import { RouteError } from '@/components/portal/RouteError'

export default function NewOperatorPlanError({ reset }: { error: Error; reset: () => void }) {
  const t = useTranslations('operatorPlans')
  return (
    <RouteError
      reset={reset}
      title={t('new.pageTitle')}
      description={t('new.description')}
      crumbs={[
        { label: t('list.title'), href: '/admin/operator-plans' },
        { label: t('new.pageTitle') },
      ]}
    />
  )
}
