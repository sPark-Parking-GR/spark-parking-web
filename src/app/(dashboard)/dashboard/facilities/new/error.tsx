'use client'

import { useTranslations } from 'next-intl'
import { RouteError } from '@/components/portal/RouteError'

export default function NewFacilityError({ reset }: { error: Error; reset: () => void }) {
  const t = useTranslations('facilities')

  return (
    <RouteError
      reset={reset}
      title={t('actions.newFacility')}
      crumbs={[
        { label: t('list.title'), href: '/dashboard/facilities' },
        { label: t('actions.newFacility') },
      ]}
    />
  )
}
