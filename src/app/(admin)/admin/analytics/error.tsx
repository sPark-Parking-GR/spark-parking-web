'use client'

import { useTranslations } from 'next-intl'
import { RouteError } from '@/components/portal/RouteError'

export default function AnalyticsError({ reset }: { error: Error; reset: () => void }) {
  const t = useTranslations('insights.analytics')
  return <RouteError reset={reset} title={t('title')} description={t('description')} />
}
