import Link from 'next/link'
import { getLocale, getTranslations } from 'next-intl/server'
import { Building2 } from 'lucide-react'
import { Card, CardHead } from '@/components/portal/Card'
import { KeyValueGrid } from '@/components/portal/KeyValueGrid'
import { Notice } from '@/components/portal/Notice'
import { StatusPill } from '@/components/portal/StatusPill'
import { DeltaPill } from '@/components/insights/DeltaPill'
import { UnreadAlerts } from '@/components/insights/UnreadAlerts'
import { StarRating } from '@/components/ratings/StarRating'
import { getFacilityForEdit } from '@/lib/api'
import { businessStatus, nextSetupStep } from '@/lib/business-status'
import type { BusinessStatus } from '@/lib/business-status'
import { loadInsightsOverview, loadOperatorAlerts } from '@/lib/insights-api'
import { computeDelta } from '@/lib/insights-format'
import { loadOnboarding } from '@/lib/onboarding-api'
import { ONBOARDING_PATH } from '@/lib/onboarding-gate'
import { loadPlanUsage } from '@/lib/plan-usage-api'
import { loadOperatorRatingsOverview } from '@/lib/ratings-api'
import { formatRatingAverage } from '@/lib/ratings-format'
import { trialState } from '@/lib/trial-state'

const HOME_ALERTS = 3
const HOME_METRICS = ['impressions', 'detailViews', 'routeRequests'] as const

const STATUS_TONE = {
  suspended: 'bad',
  pending_verification: 'warn',
  unpublished: 'neutral',
  live: 'good',
} as const satisfies Record<BusinessStatus, 'bad' | 'warn' | 'neutral' | 'good'>

/** The operator owner's lead card: what is set up, what state it is in, what to do next. */
export async function BusinessCard() {
  const [onboarding, usage] = await Promise.all([loadOnboarding(), loadPlanUsage()])
  if (!onboarding) return null

  const [t, locale] = await Promise.all([getTranslations('businessCard'), getLocale()])
  const [facility, ratings, insights, alerts] = onboarding.facilityId
    ? await Promise.all([
        getFacilityForEdit(onboarding.facilityId).catch(() => null),
        loadOperatorRatingsOverview(onboarding.facilityId),
        loadInsightsOverview({ facilityId: onboarding.facilityId, days: 7 }),
        loadOperatorAlerts({ unreadOnly: true, limit: HOME_ALERTS }),
      ])
    : [null, null, null, null]
  const rating = ratings && ratings.summary.count > 0 ? ratings.summary : null
  const status = businessStatus(onboarding.operatorStatus, facility)
  const next = nextSetupStep(onboarding.steps)
  const trial = trialState(usage)

  const planLabel = usage?.planName ?? t('plan.none')
  const trialLabel =
    trial.kind === 'active'
      ? t('plan.trialDays', { count: trial.daysLeft })
      : trial.kind === 'expired'
        ? t('plan.trialEnded')
        : null

  return (
    <Card labelledBy="business-card-title" index={0}>
      <CardHead
        titleId="business-card-title"
        icon={<Building2 size={20} strokeWidth={1.8} />}
        tone="blue"
        title={onboarding.profile.name}
        sub={t('title')}
        actions={<StatusPill tone={STATUS_TONE[status]}>{t(`status.${status}`)}</StatusPill>}
      />
      <div className="pt-cbody pt-stack">
        {status === 'pending_verification' ? (
          <Notice tone="info">{t('pendingNotice')}</Notice>
        ) : null}
        <KeyValueGrid
          columns={2}
          items={[
            {
              label: t('facility.label'),
              value: facility ? (
                <Link href={`/dashboard/facilities/${facility.id}`} className="pt-link">
                  {facility.name}
                </Link>
              ) : (
                t('facility.none')
              ),
            },
            { label: t('facility.address'), value: facility?.address ?? '—' },
            ...(rating
              ? [
                  {
                    label: t('rating.label'),
                    value: (
                      <Link href="/dashboard/ratings" className="pt-link pt-cluster">
                        <StarRating value={rating.average} />
                        {t('rating.summary', {
                          average: formatRatingAverage(rating.average, locale),
                          count: rating.count,
                        })}
                      </Link>
                    ),
                  },
                ]
              : []),
            {
              label: t('plan.label'),
              value: trialLabel ? `${planLabel} · ${trialLabel}` : planLabel,
            },
          ]}
        />
        {insights ? (
          <section aria-label={t('insights.region')} className="pt-stack">
            <KeyValueGrid
              columns={3}
              items={HOME_METRICS.map((metric) => ({
                label: t(`insights.${metric}`),
                value: (
                  <span className="pt-cluster">
                    <b className="pt-num">{insights.last7.current[metric]}</b>
                    <DeltaPill
                      delta={computeDelta(
                        insights.last7.current[metric],
                        insights.last7.previous[metric],
                      )}
                    />
                  </span>
                ),
              }))}
            />
            <small className="pt-dim">{t('insights.caption')}</small>
          </section>
        ) : null}
        {alerts && alerts.items.length > 0 ? (
          <UnreadAlerts
            alerts={alerts.items}
            unreadCount={alerts.unreadCount}
            now={insights?.generatedAt ?? new Date().toISOString()}
          />
        ) : null}
        {next ? (
          <Notice tone="warn">
            <span className="pt-cluster">
              <span>{t(`next.${next}`)}</span>
              <Link
                href={`${ONBOARDING_PATH}?step=${next}`}
                className="pt-btn pt-btn--sm pt-btn--pri"
              >
                {t('next.cta')}
              </Link>
            </span>
          </Notice>
        ) : (
          <div className="pt-cluster">
            <Link href="/dashboard/facilities" className="pt-btn pt-btn--sm">
              {t('quick.facilities')}
            </Link>
            <Link href="/dashboard/tariffs" className="pt-btn pt-btn--sm">
              {t('quick.tariffs')}
            </Link>
            <Link href="/dashboard/team" className="pt-btn pt-btn--sm">
              {t('quick.team')}
            </Link>
          </div>
        )}
      </div>
    </Card>
  )
}
