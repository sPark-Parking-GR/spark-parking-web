'use client'

import { useTranslations } from 'next-intl'
import { RouteError } from '@/components/portal/RouteError'

export default function ActivityError({ reset }: { error: Error; reset: () => void }) {
  const t = useTranslations('operatorAnalytics')
  return <RouteError reset={reset} title={t('myTitle')} description={t('myDescription')} />
}
