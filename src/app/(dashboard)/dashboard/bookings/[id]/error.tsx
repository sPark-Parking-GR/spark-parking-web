'use client'

import { useTranslations } from 'next-intl'
import { RouteError } from '@/components/portal/RouteError'

export default function BookingDetailError({ reset }: { error: Error; reset: () => void }) {
  const t = useTranslations('bookings')
  return (
    <RouteError
      reset={reset}
      title={t('title')}
      crumbs={[
        { label: t('detail.crumb'), href: '/dashboard/bookings' },
        { label: t('detail.current') },
      ]}
    />
  )
}
