'use client'

import { useTranslations } from 'next-intl'
import { RouteError } from '@/components/portal/RouteError'

export default function MobileUserDetailError({ reset }: { error: Error; reset: () => void }) {
  const t = useTranslations('adminMobileUsers.detail')

  return (
    <RouteError
      reset={reset}
      title={t('title')}
      crumbs={[{ label: t('crumb'), href: '/admin/mobile-users' }, { label: t('title') }]}
    />
  )
}
