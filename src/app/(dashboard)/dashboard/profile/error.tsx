'use client'

import { useTranslations } from 'next-intl'
import { RouteError } from '@/components/portal/RouteError'

export default function ProfileError({ reset }: { error: Error; reset: () => void }) {
  const t = useTranslations('profile')

  return (
    <RouteError
      reset={reset}
      title={t('title')}
      description={t('description')}
      errorTitle={t('loadError.title')}
    />
  )
}
