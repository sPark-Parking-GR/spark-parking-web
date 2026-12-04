import { redirect } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { getDashboardFormatters } from '@/lib/get-dashboard-formatters'
import { Building2, CalendarCheck, Gauge, Wallet } from 'lucide-react'
import { PageHeader } from '@/components/PageHeader'
import { StatCard } from '@/components/StatCard'
import { EmptyState } from '@/components/EmptyState'
import { RevenueAreaChart } from '@/components/dashboard-overview/RevenueAreaChart'
import { TopFacilitiesTable } from '@/components/TopFacilitiesTable'
import { DateRangeControl } from '@/components/DateRangeControl'
import { Card, CardHead } from '@/components/portal/Card'
import { ErrorState } from '@/components/portal/ErrorState'
import { TableCard } from '@/components/portal/TableCard'
import { ApiError, AuthRequiredError } from '@/lib/api'
import {
  getAnalyticsSummary,
  getRevenueSeries,
  getTopFacilities,
  type AnalyticsSummary,
  type RevenueSeries,
  type TopFacilities,
} from '@/lib/analytics-api'
import { buildQuery, requireSession } from '@/lib/dal'
import { RANGE_PRESETS, parseRangePreset, resolveRange, type RangePreset } from '@/lib/date-range'

const TOP_FACILITIES_LIMIT = 10

type AnalyticsErrorKind = 'mixedCurrency' | 'unknown'

interface PageProps {
  searchParams: Promise<{ range?: string }>
}

export default async function AnalyticsPage({ searchParams }: PageProps) {
  await requireSession()
  const t = await getTranslations('insights.analytics')
  const format = await getDashboardFormatters()

  const params = await searchParams
  const preset = parseRangePreset(params.range)
  const { from, to, bucket } = resolveRange(preset)

  let summary: AnalyticsSummary | null = null
  let series: RevenueSeries | null = null
  let topFacilities: TopFacilities | null = null
  let analyticsError: AnalyticsErrorKind | null = null

  try {
    const [summaryResult, seriesResult, topFacilitiesResult] = await Promise.all([
      getAnalyticsSummary({ from: from.toISOString(), to: to.toISOString() }),
      getRevenueSeries({ from: from.toISOString(), to: to.toISOString(), bucket }),
      getTopFacilities({
        from: from.toISOString(),
        to: to.toISOString(),
        limit: TOP_FACILITIES_LIMIT,
      }),
    ])
    summary = summaryResult
    series = seriesResult
    topFacilities = topFacilitiesResult
  } catch (err) {
    if (err instanceof AuthRequiredError) redirect('/login')
    if (err instanceof ApiError && err.status === 403) redirect('/login?error=restricted')
    analyticsError = err instanceof ApiError && err.status === 422 ? 'mixedCurrency' : 'unknown'
  }

  const hrefs = Object.fromEntries(
    RANGE_PRESETS.map((p) => [
      p,
      buildQuery('/admin/analytics', { range: p === '30d' ? undefined : p }),
    ]),
  ) as Record<RangePreset, string>

  const errorState = analyticsError ? <ErrorState message={t(`errors.${analyticsError}`)} /> : null

  return (
    <div className="pt-page">
      <PageHeader
        title={t('title')}
        description={t('description')}
        actions={<DateRangeControl active={preset} hrefs={hrefs} />}
      />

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
    </div>
  )
}
