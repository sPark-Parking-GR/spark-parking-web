'use client'

import { useState, useTransition } from 'react'
import type { OperatorAlert } from '@spark/types'
import { useToast } from '@/components/portal/Toast'
import { markAlertReadAction, markAllAlertsReadAction } from '@/lib/insights-actions'
import type { InsightsActionResult } from '@/lib/insights-actions'
import { useTranslations } from 'next-intl'

/** Read state for a list of alerts: reads show at once, and a refusal is toasted and undone. */
export function useAlertReads(alerts: readonly OperatorAlert[], unreadCount: number) {
  const t = useTranslations('businessInsights.alerts')
  const toast = useToast()
  const [pending, startTransition] = useTransition()
  const [locallyRead, setLocallyRead] = useState<ReadonlySet<string>>(new Set())
  const [allRead, setAllRead] = useState(false)

  const isRead = (alert: OperatorAlert) =>
    allRead || alert.readAt !== null || locallyRead.has(alert.id)
  const newlyRead = alerts.filter((a) => a.readAt === null && locallyRead.has(a.id)).length
  const unread = allRead ? 0 : Math.max(0, unreadCount - newlyRead)

  const run = (action: () => Promise<InsightsActionResult>, apply: () => void, undo: () => void) =>
    startTransition(async () => {
      apply()
      const result = await action()
      if (!result.ok) {
        undo()
        toast.show(t(result.errorKey), 'bad')
      }
    })

  const markRead = (alert: OperatorAlert) =>
    run(
      () => markAlertReadAction(alert.id),
      () => setLocallyRead((prev) => new Set(prev).add(alert.id)),
      () =>
        setLocallyRead((prev) => {
          const next = new Set(prev)
          next.delete(alert.id)
          return next
        }),
    )

  const markAll = () =>
    run(
      () => markAllAlertsReadAction(),
      () => setAllRead(true),
      () => setAllRead(false),
    )

  return { isRead, unread, pending, markRead, markAll }
}
