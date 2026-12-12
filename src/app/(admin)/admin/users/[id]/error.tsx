'use client'

import { useTranslations } from 'next-intl'
import { RouteError } from '@/components/portal/RouteError'

export default function UserDetailError({ reset }: { error: Error; reset: () => void }) {
  const t = useTranslations('adminUsers.detail')

  return (
    <RouteError
      reset={reset}
      title={t('title')}
      crumbs={[{ label: t('crumb'), href: '/admin/users' }, { label: t('title') }]}
    />
  )
}
