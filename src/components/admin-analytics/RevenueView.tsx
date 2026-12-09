import { Building2, CalendarCheck, Gauge, Wallet } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { EmptyState } from '@/components/EmptyState'
import { StatCard } from '@/components/StatCard'
import { TopFacilitiesTable } from '@/components/TopFacilitiesTable'
import { RevenueAreaChart } from '@/components/dashboard-overview/RevenueAreaChart'
import { Card, CardHead } from '@/components/portal/Card'
import { ErrorState } from '@/components/portal/ErrorState'
import { Notice } from '@/components/portal/Notice'
import { TableCard } from '@/components/portal/TableCard'
import type { AnalyticsSummary, RevenueSeries, TopFacilities } from '@/lib/analytics-api'
import { useDashboardFormatters } from '@/lib/use-dashboard-formatters'

export type RevenueErrorKind = 'mixedCurrency' | 'unknown'

interface Props {
  summary: AnalyticsSummary | null
  series: RevenueSeries | null
  topFacilities: TopFacilities | null
  error: RevenueErrorKind | null
  billingEnabled: boolean
}

export function RevenueView({ summary, series, topFacilities, error, billingEnabled }: Props) {
  const t = useTranslations('insights.analytics')
  const tHub = useTranslations('adminAnalytics.revenue')
  const format = useDashboardFormatters()

  const errorState = error ? <ErrorState message={t(`errors.${error}`)} /> : null

  return (
    <>
      {billingEnabled ? null : (
        <Notice tone="info" title={tHub('billingOffTitle')}>
          {tHub('billingOffMessage')}
        </Notice>
      )}

      <div className="pt-kpis" data-count={3}>
        <StatCard
          label={t('stats.totalRevenue.label')}
          value={summary ? format.money(summary.netRevenueCents, summary.currency) : '—'}
          hint={t('stats.totalRevenue.hint')}
          icon={Wallet}
          tone="amber"
          index={0}
        />
        <StatCard
          label={t('stats.bookings.label')}
          value={summary ? format.number(summary.bookingCount) : '—'}
          hint={t('stats.bookings.hint')}
          icon={CalendarCheck}
          tone="green"
          index={1}
        />
        <StatCard
          label={t('stats.avgTicket.label')}
          value={summary ? format.money(summary.averageTicketCents, summary.currency) : '—'}
          hint={t('stats.avgTicket.hint')}
          icon={Gauge}
          tone="cyan"
          index={2}
        />
      </div>

      <div className="pt-halves">
        {series && series.points.length > 0 ? (
          <RevenueAreaChart
            points={series.points}
            currency={series.currency}
            bucket={series.bucket}
          />
        ) : (
          <Card index={3} labelledBy="analytics-revenue">
            <CardHead
              flat
              titleId="analytics-revenue"
              title={t('revenuePanel.title')}
              sub={t('revenuePanel.subtitle')}
            />
            {errorState ?? (
              <EmptyState
                variant="inset"
                title={t('revenuePanel.emptyTitle')}
                message={t('revenuePanel.emptyMessage')}
              />
            )}
          </Card>
        )}

        <TableCard
          title={t('topFacilitiesPanel.title')}
          titleId="analytics-top-facilities"
          sub={t('topFacilitiesPanel.subtitle')}
        >
          {errorState ??
            (topFacilities && topFacilities.items.length > 0 ? (
              <TopFacilitiesTable items={topFacilities.items} currency={topFacilities.currency} />
            ) : (
              <EmptyState
                variant="inset"
                title={t('topFacilitiesPanel.emptyTitle')}
                message={t('topFacilitiesPanel.emptyMessage')}
                icon={Building2}
              />
            ))}
        </TableCard>
      </div>
    </>
  )
}
