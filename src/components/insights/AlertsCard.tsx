'use client'

import { Bell, BellOff, CheckCheck } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { OperatorAlert } from '@spark/types'
import { Card, CardHead } from '@/components/portal/Card'
import { StateBlock } from '@/components/portal/StateBlock'
import { AlertList } from './AlertList'
import { useAlertReads } from './useAlertReads'

interface Props {
  alerts: readonly OperatorAlert[]
  unreadCount: number
  now: string
}

/** Everything the platform noticed about the business, newest first, on the insights page. */
export function AlertsCard({ alerts, unreadCount, now }: Props) {
  const t = useTranslations('businessInsights.alerts')
  const { isRead, unread, pending, markRead, markAll } = useAlertReads(alerts, unreadCount)

  return (
    <Card id="alerts" className="pt-sec" index={5} labelledBy="insights-alerts-title">
      <CardHead
        flat
        titleId="insights-alerts-title"
        icon={<Bell size={20} strokeWidth={1.8} />}
        tone="amber"
        title={t('title')}
        sub={unread === 0 ? t('allRead') : t('unread', { count: unread })}
        actions={
          unread > 0 ? (
            <button
              type="button"
              className="pt-btn pt-btn--sm"
              aria-busy={pending}
              disabled={pending}
              onClick={markAll}
            >
              <CheckCheck size={14} strokeWidth={1.8} aria-hidden="true" />
              {t('markAll')}
            </button>
          ) : undefined
        }
      />
      <div className="pt-cbody">
        {alerts.length === 0 ? (
          <StateBlock
            variant="bare"
            compact
            icon={<BellOff size={22} strokeWidth={1.8} />}
            title={t('emptyTitle')}
            message={t('emptyMessage')}
          />
        ) : (
          <AlertList alerts={alerts} now={now} isRead={isRead} onMarkRead={markRead} />
        )}
      </div>
    </Card>
  )
}
