import { Repeat } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { AdminSubscriptionStats, SubscriptionSideStats } from '@spark/types'
import { EmptyState } from '@/components/EmptyState'
import { Card, CardHead } from '@/components/portal/Card'
import { KeyValueGrid } from '@/components/portal/KeyValueGrid'
import { TableCard } from '@/components/portal/TableCard'
import { useDashboardFormatters } from '@/lib/use-dashboard-formatters'
import { BreakdownCard } from './BreakdownCard'
import { useKeyLabel } from './labels'

function Side({
  side,
  stats,
  currency,
  index,
}: {
  side: 'operator' | 'driver'
  stats: SubscriptionSideStats
  currency: string
  index: number
}) {
  const t = useTranslations('adminAnalytics.subscriptions')
  const f = useDashboardFormatters()
  const statusLabel = useKeyLabel('subscriptionStatus')

  return (
    <div className="pt-col">
      <Card index={index} labelledBy={`subscriptions-${side}`}>
        <CardHead
          flat
          titleId={`subscriptions-${side}`}
          icon={<Repeat size={20} strokeWidth={1.8} />}
          tone={side === 'operator' ? 'violet' : 'cyan'}
          title={t(`${side}.title`)}
          sub={t(`${side}.subtitle`)}
        />
        <div className="pt-cbody">
          <KeyValueGrid
            columns={2}
            items={[
              { label: t('recurring'), value: f.money(stats.monthlyRecurringCents, currency) },
              { label: t('new'), value: f.number(stats.newInRange) },
              { label: t('cancelled'), value: f.number(stats.cancelledInRange) },
              { label: t('trialConversions'), value: f.number(stats.trialConversions) },
            ]}
          />
        </div>
      </Card>

      <BreakdownCard
        id={`subscriptions-${side}-status`}
        title={t('byStatus.title')}
        counts={stats.byStatus}
        label={statusLabel}
      />

      <TableCard title={t('byPlan.title')} titleId={`subscriptions-${side}-plans`}>
        {stats.byPlan.length === 0 ? (
          <EmptyState
            variant="inset"
            title={t('byPlan.emptyTitle')}
            message={t('byPlan.emptyMessage')}
          />
        ) : (
          <table className="pt-tbl pt-tbl--stack">
            <thead>
              <tr>
                <th scope="col">{t('byPlan.plan')}</th>
                <th scope="col" className="pt-r">
                  {t('byPlan.active')}
                </th>
                <th scope="col" className="pt-r">
                  {t('byPlan.trialing')}
                </th>
              </tr>
            </thead>
            <tbody>
              {stats.byPlan.map((plan) => (
                <tr key={plan.planId}>
                  <td className="pt-ref">{plan.planName}</td>
                  <td data-label={t('byPlan.active')} className="pt-r pt-num">
                    {f.number(plan.active)}
                  </td>
                  <td data-label={t('byPlan.trialing')} className="pt-r pt-num">
                    {f.number(plan.trialing)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </TableCard>
    </div>
  )
}

/** Operator and driver subscriptions side by side, in the same order and wording. */
export function SubscriptionsView({ stats }: { stats: AdminSubscriptionStats }) {
  return (
    <div className="pt-halves">
      <Side side="operator" stats={stats.operator} currency={stats.currency} index={0} />
      <Side side="driver" stats={stats.driver} currency={stats.currency} index={1} />
    </div>
  )
}
