import { getTranslations } from 'next-intl/server'
import { BellRing, CalendarCheck, Euro, Star } from 'lucide-react'
import { StatCard } from './StatCard'
import { getDashboardFormatters } from '@/lib/get-dashboard-formatters'
import type { OperatorDetail } from '@/lib/operator-actions'

interface Props {
  operator: Pick<OperatorDetail, 'id' | 'activity' | 'ratings' | 'openAlerts'>
}

/** The operator's last 30 days at a glance; each tile opens the list it summarises. */
export async function OperatorActivityKpis({ operator }: Props) {
  const t = await getTranslations('onboarding.detail.activity')
  const format = await getDashboardFormatters()
  const { activity, ratings } = operator

  const revenue = activity.revenue
  const gross = revenue?.map((r) => format.money(r.grossCents, r.currency)).join(' · ')
  const refunded = (revenue ?? [])
    .filter((r) => r.refundedCents > 0)
    .map((r) => format.money(r.refundedCents, r.currency))
    .join(' · ')

  return (
    <div className="pt-kpis" data-count={revenue ? 4 : 3}>
      <StatCard
        label={t('bookings')}
        value={format.number(activity.bookings)}
        hint={t('windowHint')}
        icon={CalendarCheck}
        tone="blue"
        index={0}
        href={`/admin/bookings?operatorId=${encodeURIComponent(operator.id)}`}
      />
      {revenue ? (
        <StatCard
          label={t('revenue')}
          value={gross || format.money(0, 'EUR')}
          hint={t('windowHint')}
          icon={Euro}
          tone="good"
          index={1}
          trend={refunded ? t('refunded', { amount: refunded }) : undefined}
          warn={Boolean(refunded)}
        />
      ) : null}
      <StatCard
        label={t('rating')}
        value={
          ratings.average === null ? '—' : format.number(Math.round(ratings.average * 10) / 10)
        }
        hint={t('ratingHint', { count: ratings.count })}
        icon={Star}
        tone="amber"
        index={2}
        trend={ratings.hiddenCount > 0 ? t('hidden', { count: ratings.hiddenCount }) : undefined}
        href={`/admin/reviews?operatorId=${encodeURIComponent(operator.id)}`}
      />
      <StatCard
        label={t('alerts')}
        value={format.number(operator.openAlerts.length)}
        icon={BellRing}
        tone={operator.openAlerts.length > 0 ? 'warn' : 'neutral'}
        index={3}
      />
    </div>
  )
}
