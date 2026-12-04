'use client'

import { useTranslations } from 'next-intl'
import { RouteError } from '@/components/portal/RouteError'

export default function BookingsError({ reset }: { error: Error; reset: () => void }) {
  const t = useTranslations('bookings')
  return <RouteError reset={reset} title={t('title')} description={t('description')} />
}
