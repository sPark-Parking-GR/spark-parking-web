'use client'

import { useTranslations } from 'next-intl'
import { RouteError } from '@/components/portal/RouteError'

export default function NewTariffError({ reset }: { error: Error; reset: () => void }) {
  const t = useTranslations('tariffs')
  return (
    <RouteError
      reset={reset}
      title={t('new.pageTitle')}
      crumbs={[
        { label: t('list.title'), href: '/dashboard/tariffs' },
        { label: t('new.pageTitle') },
      ]}
    />
  )
}
