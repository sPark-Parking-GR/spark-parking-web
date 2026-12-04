'use client'

import { useTranslations } from 'next-intl'
import { RouteError } from '@/components/portal/RouteError'

export default function MobileUsersError({ reset }: { error: Error; reset: () => void }) {
  const t = useTranslations('adminMobileUsers')

  return <RouteError reset={reset} title={t('title')} description={t('description')} />
}
