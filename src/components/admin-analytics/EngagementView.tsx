import { Bookmark, CalendarCheck, Navigation, Search, SquareParking } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { AdminEngagementStats } from '@spark/types'
import { EmptyState } from '@/components/EmptyState'
import { StatCard } from '@/components/StatCard'
import type { StatTone } from '@/components/StatCard'
import { TableCard } from '@/components/portal/TableCard'
import { Tabs } from '@/components/portal/Tabs'
import type { TabItem } from '@/components/portal/Tabs'
import { ENGAGEMENT_METRICS } from '@/lib/insights-format'
import type { EngagementMetric } from '@/lib/insights-format'
import { useDashboardFormatters } from '@/lib/use-dashboard-formatters'
import { DailyLineChart } from './DailyLineChart'
import { DeltaTrend } from './DeltaTrend'
import { useKeyLabel } from './labels'

export const ENGAGEMENT_TILES: Record<EngagementMetric, { icon: LucideIcon; tone: StatTone }> = {
  impressions: { icon: Search, tone: 'blue' },
  detailViews: { icon: SquareParking, tone: 'violet' },
  routeRequests: { icon: Navigation, tone: 'cyan' },
  saves: { icon: Bookmark, tone: 'amber' },
  bookings: { icon: CalendarCheck, tone: 'green' },
}

const CHART_METRICS = ['impressions', 'detailViews', 'routeRequests'] as const

interface Props {
  stats: AdminEngagementStats
  /** Pill links that narrow the figures to one facility kind; the active one is marked. */
  kindItems: readonly TabItem[]
}

export function EngagementView({ stats, kindItems }: Props) {
  const t = useTranslations('adminAnalytics.engagement')
  const tMetrics = useTranslations('businessInsights.metrics')
  const f = useDashboardFormatters()
  const kindLabel = useKeyLabel('facilityKind')
  const kinds = Object.entries(stats.byKind)

  return (
    <>
      <Tabs label={t('kindFilter')} items={kindItems} />

      <section
        className="pt-kpis"
        aria-label={t('tilesRegion')}
        data-count={ENGAGEMENT_METRICS.length}
      >
        {ENGAGEMENT_METRICS.map((metric, index) => (
          <StatCard
            key={metric}
            index={index}
            icon={ENGAGEMENT_TILES[metric].icon}
            tone={ENGAGEMENT_TILES[metric].tone}
            label={tMetrics(`${metric}.label`)}
            hint={t(`hints.${metric}`)}
            value={f.number(stats.totals[metric])}
            trend={<DeltaTrend current={stats.totals[metric]} previous={stats.previous[metric]} />}
          />
        ))}
      </section>

      <DailyLineChart
        id="engagement-series"
        title={t('series.title')}
        sub={t('series.subtitle')}
        series={CHART_METRICS.map((key) => ({ key, label: tMetrics(`${key}.label`) }))}
        points={stats.series}
        index={5}
      />

      <TableCard title={t('byKind.title')} titleId="engagement-by-kind" sub={t('byKind.subtitle')}>
        {kinds.length === 0 ? (
          <EmptyState
            variant="inset"
            title={t('byKind.emptyTitle')}
            message={t('byKind.emptyMessage')}
          />
        ) : (
          <table className="pt-tbl pt-tbl--stack">
            <thead>
              <tr>
                <th scope="col">{t('cols.kind')}</th>
                {ENGAGEMENT_METRICS.map((metric) => (
                  <th key={metric} scope="col" className="pt-r">
                    {tMetrics(`${metric}.label`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {kinds.map(([kind, counts]) => (
                <tr key={kind}>
                  <td className="pt-ref">{kindLabel(kind)}</td>
                  {ENGAGEMENT_METRICS.map((metric) => (
                    <td
                      key={metric}
                      data-label={tMetrics(`${metric}.label`)}
                      className="pt-r pt-num"
                    >
                      {f.number(counts[metric])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </TableCard>

      <TableCard title={t('top.title')} titleId="engagement-top" sub={t('top.subtitle')}>
        {stats.topFacilities.length === 0 ? (
          <EmptyState variant="inset" title={t('top.emptyTitle')} message={t('top.emptyMessage')} />
        ) : (
          <table className="pt-tbl pt-tbl--stack">
            <thead>
              <tr>
                <th scope="col">{t('cols.facility')}</th>
                <th scope="col" className="pt-c-opt">
                  {t('cols.kind')}
                </th>
                {ENGAGEMENT_METRICS.map((metric) => (
                  <th key={metric} scope="col" className="pt-r">
                    {tMetrics(`${metric}.label`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {stats.topFacilities.map((row) => (
                <tr key={row.facilityId}>
                  <td className="pt-ref">
                    {row.facilityName}
                    {row.operatorName ? (
                      <span className="pt-cell-sub">{row.operatorName}</span>
                    ) : null}
                  </td>
                  <td data-label={t('cols.kind')} className="pt-c-opt">
                    {kindLabel(row.kind)}
                  </td>
                  {ENGAGEMENT_METRICS.map((metric) => (
                    <td
                      key={metric}
                      data-label={tMetrics(`${metric}.label`)}
                      className="pt-r pt-num"
                    >
                      {f.number(row[metric])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </TableCard>
    </>
  )
}
