import { useTranslations } from 'next-intl'
import { Check, Clock, Gauge, Gem, Sparkles, X } from 'lucide-react'
import { Card, CardHead } from '@/components/portal/Card'
import { KeyValueGrid } from '@/components/portal/KeyValueGrid'
import { Notice } from '@/components/portal/Notice'
import { StatusPill } from '@/components/portal/StatusPill'
import type { Tone } from '@/components/portal/tone'
import { FEATURE_LABEL_KEY, STATUS_LABEL_KEY, bpsToPercentInput } from '@/lib/operator-plan-schema'
import { parseDateOnly } from '@/lib/datetime'
import { useDashboardFormatters } from '@/lib/use-dashboard-formatters'
import type { DashboardFormatters } from '@/lib/dashboard-format'
import type { QuotaKey } from '@/lib/operator-plan-schema'
import type { MyOperatorSubscription } from '@/lib/operator-subscription-api'
import type { OperatorUsage, SubscriptionStatus } from '@spark/types'

interface Props {
  subscription: MyOperatorSubscription
}

const USAGE_ROWS: { quota: QuotaKey; usage: keyof OperatorUsage }[] = [
  { quota: 'maxFacilities', usage: 'facilities' },
  { quota: 'maxTariffPlans', usage: 'tariffPlans' },
  { quota: 'maxStaffSeats', usage: 'staffSeats' },
]

const STATUS_PILL: Record<SubscriptionStatus, { tone: Tone; icon: typeof Check }> = {
  TRIALING: { tone: 'warn', icon: Clock },
  ACTIVE: { tone: 'good', icon: Check },
  PAST_DUE: { tone: 'bad', icon: X },
  CANCELLED: { tone: 'neutral', icon: Check },
}

// The wire value is an instant, but a billing period is a calendar range — taking the date
// half keeps it off the day boundary that a local-time reparse of the instant would cross.
function periodDate(iso: string, format: DashboardFormatters): string {
  const date = parseDateOnly(iso.slice(0, 10))
  return date ? format.dateTime(date, { day: 'numeric', month: 'short', year: 'numeric' }) : ''
}

type UsagePressure = 'ok' | 'near' | 'full'

/**
 * The same 80%/100% boundaries the API nudges on, and computed the same way — integer
 * comparison, `null` is unlimited, and a limit of 0 is only "full" once something is
 * actually held. A page that drew the warning at a different line from the one the email is
 * sent at would make the two contradict each other.
 */
function pressureOf(current: number, limit: number | null): UsagePressure {
  if (limit === null) return 'ok'
  if (limit === 0) return current > 0 ? 'full' : 'ok'
  if (current >= limit) return 'full'
  return current * 100 >= limit * 80 ? 'near' : 'ok'
}

export function BillingPlanPanel({ subscription }: Props) {
  const t = useTranslations('billing')
  const format = useDashboardFormatters()

  const usageRows = USAGE_ROWS.map((row) => {
    const limit = subscription.entitlements[row.quota]
    const current = subscription.usage[row.usage]
    return { ...row, limit, current, pressure: pressureOf(current, limit) }
  })
  const trialExpired = subscription.source === 'trial_expired'
  const pressured = trialExpired ? [] : usageRows.filter((row) => row.pressure !== 'ok')

  const { currentPeriodStart: start, currentPeriodEnd: end } = subscription
  const period =
    start && end
      ? t('current.periodValue', { start: periodDate(start, format), end: periodDate(end, format) })
      : t('current.noPeriod')

  const status = subscription.status ? STATUS_PILL[subscription.status] : null
  const StatusIcon = status?.icon

  return (
    <div className="pt-split">
      <div className="pt-sticky">
        <aside className="pt-card pt-idc pt-rise" aria-label={t('current.heading')}>
          <div className="pt-idc__cover" aria-hidden="true" />
          <div className="pt-idc__in">
            <span className="pt-avatar" aria-hidden="true">
              <Gem size={34} strokeWidth={1.8} />
            </span>
            <div className="pt-idc__text">
              <b>{subscription.planName ?? t('current.noPlan')}</b>
              <small>{t('current.subtitle')}</small>
              {status && StatusIcon && subscription.status ? (
                <StatusPill tone={status.tone} icon={<StatusIcon size={13} strokeWidth={2.4} />}>
                  {t(`current.statusOptions.${STATUS_LABEL_KEY[subscription.status]}`)}
                </StatusPill>
              ) : (
                <StatusPill tone="neutral">{t('current.noStatus')}</StatusPill>
              )}
            </div>
          </div>
          <KeyValueGrid
            items={[
              { label: t('current.period'), value: period },
              {
                label: t('current.commission'),
                value: t('current.commissionValue', {
                  percent: bpsToPercentInput(subscription.entitlements.commissionBps),
                }),
              },
            ]}
          />
        </aside>
      </div>

      <div className="pt-col">
        {subscription.source === 'exempt' ? (
          <Notice tone="info">{t('current.exempt')}</Notice>
        ) : null}
        {trialExpired ? (
          <Notice tone="warn">
            {subscription.trialEndsAt
              ? `${t('current.trialEnded', { date: periodDate(subscription.trialEndsAt, format) })} `
              : ''}
            {t('current.choosePlan')}
          </Notice>
        ) : subscription.trialEndsAt ? (
          <Notice tone="info">
            {t('current.trialEnds', { date: periodDate(subscription.trialEndsAt, format) })}
          </Notice>
        ) : null}
        {subscription.cancelAtPeriodEnd && end ? (
          <Notice tone="warn">{t('current.cancelling', { date: periodDate(end, format) })}</Notice>
        ) : null}
        {pressured.length > 0 ? (
          <Notice tone="warn">
            {t(
              pressured.some((row) => row.pressure === 'full')
                ? 'usage.atLimit'
                : 'usage.nearLimit',
              { resources: pressured.map((row) => t(`usage.${row.quota}`)).join(', ') },
            )}
          </Notice>
        ) : null}

        <Card index={1} labelledBy="billing-usage">
          <CardHead
            flat
            titleId="billing-usage"
            icon={<Gauge size={20} strokeWidth={1.8} />}
            tone="cyan"
            title={t('usage.heading')}
          />
          <div className="pt-tblwrap">
            <table className="pt-tbl">
              <thead>
                <tr>
                  <th scope="col">{t('usage.resource')}</th>
                  <th scope="col" className="pt-r">
                    {t('usage.column')}
                  </th>
                </tr>
              </thead>
              <tbody>
                {usageRows.map((row) => (
                  <tr key={row.quota}>
                    <td>{t(`usage.${row.quota}`)}</td>
                    <td className="pt-r pt-num">
                      {trialExpired
                        ? row.current
                        : t('usage.value', {
                            current: row.current,
                            limit:
                              row.limit === null ? t('usage.unlimitedShort') : String(row.limit),
                          })}{' '}
                      {trialExpired || row.pressure === 'ok' ? null : (
                        <StatusPill tone={row.pressure === 'full' ? 'bad' : 'warn'} size="sm">
                          {t(
                            row.pressure === 'full' ? 'usage.atLimitBadge' : 'usage.nearLimitBadge',
                          )}
                        </StatusPill>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card index={2} labelledBy="billing-features">
          <CardHead
            flat
            titleId="billing-features"
            icon={<Sparkles size={20} strokeWidth={1.8} />}
            tone="violet"
            title={t('features.heading')}
          />
          <div className="pt-cbody">
            {subscription.entitlements.features.length === 0 ? (
              <p className="pt-muted">{t('features.none')}</p>
            ) : (
              <div className="pt-cluster">
                {subscription.entitlements.features.map((feature) => (
                  <StatusPill
                    key={feature}
                    tone="good"
                    icon={<Check size={13} strokeWidth={2.4} />}
                  >
                    {t(`features.names.${FEATURE_LABEL_KEY[feature]}`)}
                  </StatusPill>
                ))}
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  )
}
