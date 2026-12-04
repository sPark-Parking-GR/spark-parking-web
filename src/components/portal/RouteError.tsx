'use client'

import { startTransition } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { PageHeader } from '@/components/PageHeader'
import type { Crumbs } from './Breadcrumbs'
import { ErrorState } from './ErrorState'

interface Props {
  reset: () => void
  /** The page's own head, so the person still sees where they are. */
  title: string
  description?: string
  crumbs?: Crumbs
  /** Names what failed when "this page" is too vague (the error card's heading). */
  errorTitle?: string
  message?: string
}

/**
 * Body of a route's error.tsx. "Try again" refetches the server payload as well as clearing
 * the boundary: reset() alone would re-render the same failed result.
 */
export function RouteError({ reset, title, description, crumbs, errorTitle, message }: Props) {
  const t = useTranslations('portal.routeError')
  const router = useRouter()

  return (
    <div className="pt-page">
      <PageHeader title={title} description={description} crumbs={crumbs} />
      <ErrorState
        variant="card"
        title={errorTitle ?? t('title')}
        message={message ?? t('message')}
        onRetry={() =>
          startTransition(() => {
            router.refresh()
            reset()
          })
        }
      />
    </div>
  )
}
