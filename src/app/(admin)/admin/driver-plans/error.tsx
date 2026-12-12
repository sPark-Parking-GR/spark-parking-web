'use client'

import { useTranslations } from 'next-intl'
import { RouteError } from '@/components/portal/RouteError'

export default function DriverPlansError({ reset }: { error: Error; reset: () => void }) {
  const t = useTranslations('driverPlans')
  return <RouteError reset={reset} title={t('list.title')} description={t('list.description')} />
}
