'use client'

import { useTranslations } from 'next-intl'
import { RouteError } from '@/components/portal/RouteError'

export default function TrashError({ reset }: { error: Error; reset: () => void }) {
  const t = useTranslations('adminLifecycle.trash')

  return <RouteError reset={reset} title={t('title')} description={t('description')} />
}
