'use client'

import Link from 'next/link'
import { Check } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import type { OperatorAlert } from '@spark/types'
import { useBillingEnabled } from '@/components/PlanGate'
import { IconTile } from '@/components/portal/Card'
import { StatusPill } from '@/components/portal/StatusPill'
import {
  ALERT_REMINDER_MAX,
  alertHref,
  alertMessageParams,
  alertReminder,
  formatRelativeTime,
} from '@/lib/insights-format'
import { ALERT_ICONS, ALERT_TONES } from './alert-kinds'

interface Props {
  alerts: readonly OperatorAlert[]
  /** The moment the page was rendered, so relative times read the same on server and client. */
  now: string
  isRead: (alert: OperatorAlert) => boolean
  onMarkRead: (alert: OperatorAlert) => void
}

export function AlertList({ alerts, now, isRead, onMarkRead }: Props) {
  const t = useTranslations('businessInsights.alerts')
  const locale = useLocale()
  const billingEnabled = useBillingEnabled()
  const fallbacks = { facility: t('fallbackFacility'), unknown: t('unknownValue') }

  return (
    <ul className="pt-list">
      {alerts.map((alert) => {
        const Icon = ALERT_ICONS[alert.kind]
        const read = isRead(alert)
        const href = alertHref(alert, billingEnabled)
        const reminder = alertReminder(alert)
        return (
          <li key={alert.id} data-read={read ? 'true' : 'false'}>
            <IconTile tone={ALERT_TONES[alert.severity]} size="sm">
              <Icon size={18} strokeWidth={1.8} />
            </IconTile>
            <div className="pt-list__main">
              <span className="pt-list__title pt-list__title--wrap">
                {t(`kinds.${alert.kind}`, alertMessageParams(alert, fallbacks))}
              </span>
              <span className="pt-list__sub">
                <time dateTime={alert.createdAt}>
                  {formatRelativeTime(alert.createdAt, new Date(now), locale)}
                </time>
                {reminder === null ? null : (
                  <>
                    {' · '}
                    <StatusPill tone="amber" size="sm">
                      {t('reminder', { number: reminder, max: ALERT_REMINDER_MAX })}
                    </StatusPill>
                  </>
                )}
                {href ? (
                  <>
                    {' · '}
                    <Link href={href} className="pt-tlink">
                      {t(`actions.${alert.kind}`)}
                    </Link>
                  </>
                ) : null}
              </span>
            </div>
            <div className="pt-list__end">
              {read ? null : (
                <>
                  <StatusPill tone="blue" size="sm">
                    {t('new')}
                  </StatusPill>
                  <button
                    type="button"
                    className="pt-ibtn pt-ibtn--sm"
                    aria-label={t('markRead')}
                    data-tooltip={t('markRead')}
                    data-tooltip-pos="left"
                    onClick={() => onMarkRead(alert)}
                  >
                    <Check size={16} strokeWidth={1.8} aria-hidden="true" />
                  </button>
                </>
              )}
            </div>
          </li>
        )
      })}
    </ul>
  )
}
