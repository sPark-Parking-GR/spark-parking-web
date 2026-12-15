'use client'

import { useTranslations } from 'next-intl'
import { RouteError } from '@/components/portal/RouteError'

export default function ReviewsError({ reset }: { error: Error; reset: () => void }) {
  const t = useTranslations('ratings')
  const tNav = useTranslations('nav')
  return (
    <RouteError
      reset={reset}
      title={tNav('reviewModeration')}
      description={t('queue.description')}
    />
  )
}
