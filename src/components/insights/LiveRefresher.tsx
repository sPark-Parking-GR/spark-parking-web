'use client'

import { RefreshCw } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { useEffect, useState } from 'react'
import { StatusPill } from '@/components/portal/StatusPill'
import { useDashboardFormatters } from '@/lib/use-dashboard-formatters'
import { useDashboardTransition } from '@/components/dashboard-overview/useRouterRefresh'

export const LIVE_REFRESH_MS = 30_000

interface Props {
  /** When the server built the page; the "Updated" time shown is this moment. */
  generatedAt: string
  intervalMs?: number
}

function prefersReducedMotion(): boolean {
  return typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
    : false
}

/**
 * Re-renders the page's server data every 30 seconds while the tab is visible. A hidden tab
 * stops its timer and refreshes once on return, so a forgotten tab costs the API nothing.
 */
export function LiveRefresher({ generatedAt, intervalMs = LIVE_REFRESH_MS }: Props) {
  const t = useTranslations('businessInsights.live')
  const tStates = useTranslations('dashboardStates')
  const f = useDashboardFormatters()
  const router = useRouter()
  const [pending, startTransition] = useDashboardTransition()
  const [updatedAt, setUpdatedAt] = useState<string | null>(null)
  const [reduced, setReduced] = useState(false)

  useEffect(() => {
    setUpdatedAt(f.dateTime(generatedAt, { timeStyle: 'medium', hourCycle: 'h23' }))
  }, [generatedAt, f])

  useEffect(() => setReduced(prefersReducedMotion()), [])

  useEffect(() => {
    const refresh = () => startTransition(() => router.refresh())
    let timer: ReturnType<typeof setInterval> | null = null
    const start = () => {
      if (timer === null) timer = setInterval(refresh, intervalMs)
    }
    const stop = () => {
      if (timer !== null) clearInterval(timer)
      timer = null
    }
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        refresh()
        start()
      } else {
        stop()
      }
    }

    if (document.visibilityState === 'visible') start()
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      stop()
    }
  }, [intervalMs, router, startTransition])

  return (
    <>
      <StatusPill tone="good" dot pulse={!reduced} size="sm">
        {t('label')}
      </StatusPill>
      <div className="pt-refresh">
        <span className="pt-refresh__text" aria-live="off">
          {pending ? tStates('updating') : updatedAt ? t('updated', { time: updatedAt }) : ''}
        </span>
        <button
          type="button"
          className="pt-ibtn"
          aria-label={tStates('refresh')}
          aria-busy={pending}
          data-tooltip={tStates('refresh')}
          data-tooltip-pos="bottom"
          onClick={() => startTransition(() => router.refresh())}
        >
          <RefreshCw size={18} strokeWidth={1.8} aria-hidden="true" />
        </button>
      </div>
    </>
  )
}
