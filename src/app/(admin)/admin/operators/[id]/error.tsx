'use client'

import { useTranslations } from 'next-intl'
import { RouteError } from '@/components/portal/RouteError'

export default function OperatorDetailError({ reset }: { error: Error; reset: () => void }) {
  const t = useTranslations('onboarding.detail')

  return (
    <RouteError
      reset={reset}
      title={t('title')}
      crumbs={[{ label: t('crumb'), href: '/admin/operators' }, { label: t('title') }]}
    />
  )
}
