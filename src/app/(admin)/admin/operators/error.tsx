'use client'

import { useTranslations } from 'next-intl'
import { RouteError } from '@/components/portal/RouteError'

export default function OperatorsError({ reset }: { error: Error; reset: () => void }) {
  const t = useTranslations('onboarding')

  return (
    <RouteError
      reset={reset}
      title={t('operators.title')}
      description={t('operators.description')}
    />
  )
}
