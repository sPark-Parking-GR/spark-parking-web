'use client'

import Link from 'next/link'
import { useTranslations } from 'next-intl'
import type { OperatorAlert } from '@spark/types'
import { AlertList } from './AlertList'
import { useAlertReads } from './useAlertReads'

interface Props {
  alerts: readonly OperatorAlert[]
  unreadCount: number
  now: string
}

/** The few newest unread alerts, for the dashboard home card; reading one keeps it in place, struck off. */
export function UnreadAlerts({ alerts, unreadCount, now }: Props) {
  const t = useTranslations('businessInsights.alerts')
  const { isRead, markRead } = useAlertReads(alerts, unreadCount)

  return (
    <div className="pt-stack">
      <AlertList alerts={alerts} now={now} isRead={isRead} onMarkRead={markRead} />
      {unreadCount > alerts.length ? (
        <Link href="/dashboard/insights#alerts" className="pt-link">
          {t('viewAll', { count: unreadCount })}
        </Link>
      ) : null}
    </div>
  )
}
