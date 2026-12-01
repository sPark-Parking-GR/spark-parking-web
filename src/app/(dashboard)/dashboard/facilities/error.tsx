'use client'

import { useTranslations } from 'next-intl'
import { RouteError } from '@/components/portal/RouteError'

export default function FacilitiesError({ reset }: { error: Error; reset: () => void }) {
  const t = useTranslations('facilities')

  return <RouteError reset={reset} title={t('list.title')} />
}
