'use client'

import { useTranslations } from 'next-intl'
import { ErrorState } from '@/components/portal/ErrorState'
import { useRefresh } from './useRouterRefresh'

interface Props {
  message?: string
  retryable?: boolean
  onRetry?: () => void
}

export function SectionError({ message, retryable = true, onRetry }: Props) {
  const t = useTranslations('dashboardStates')
  const { pending, refresh } = useRefresh()

  return (
    <ErrorState
      snug
      message={message ?? t('errorMessage')}
      pending={pending}
      onRetry={
        retryable
          ? () => {
              onRetry?.()
              refresh()
            }
          : undefined
      }
    />
  )
}
