import { useLocale, useTranslations } from 'next-intl'
import type { InsightsPortfolio } from '@spark/types'
import { DailyLineChart } from '@/components/admin-analytics/DailyLineChart'
import { DeltaTrend } from '@/components/admin-analytics/DeltaTrend'
import { ENGAGEMENT_TILES } from '@/components/admin-analytics/EngagementView'
import { EmptyState } from '@/components/EmptyState'
import { StatCard } from '@/components/StatCard'
import { LockedFeature } from '@/components/portal/LockedFeature'
import { TableCard } from '@/components/portal/TableCard'
import { ENGAGEMENT_METRICS } from '@/lib/insights-format'
import { formatRatingAverage } from '@/lib/ratings-format'
import { useDashboardFormatters } from '@/lib/use-dashboard-formatters'

const CHART_METRICS = ['impressions', 'detailViews', 'routeRequests'] as const

/** All of an operator's car parks added together: totals against the period before, the daily series, a ranking. */
export function PortfolioView({ portfolio }: { portfolio: InsightsPortfolio }) {
  const t = useTranslations('operatorAnalytics.portfolio')
  const tMetrics = useTranslations('businessInsights.metrics')
  const locale = useLocale()
  const f = useDashboardFormatters()
  const ranked = [...portfolio.facilities].sort((a, b) => b.impressions - a.impressions)

  return (
    <div className="pt-col">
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
            hint={tMetrics(`${metric}.hint`)}
            value={f.number(portfolio.totals[metric])}
            trend={
              <DeltaTrend
                current={portfolio.totals[metric]}
                previous={portfolio.previous[metric]}
              />
            }
          />
        ))}
      </section>

      <DailyLineChart
        id="portfolio-series"
        title={t('series.title')}
        sub={t('series.subtitle')}
        series={CHART_METRICS.map((key) => ({ key, label: tMetrics(`${key}.label`) }))}
        points={portfolio.series}
        index={5}
      />

      <TableCard title={t('ranking.title')} titleId="portfolio-ranking" sub={t('ranking.subtitle')}>
        {ranked.length === 0 ? (
          <EmptyState
            variant="inset"
            title={t('ranking.emptyTitle')}
            message={t('ranking.emptyMessage')}
          />
        ) : (
          <table className="pt-tbl pt-tbl--stack">
            <thead>
              <tr>
                <th scope="col" className="pt-r">
                  {t('ranking.cols.rank')}
                </th>
                <th scope="col">{t('ranking.cols.facility')}</th>
                {ENGAGEMENT_METRICS.map((metric) => (
                  <th key={metric} scope="col" className="pt-r">
                    {tMetrics(`${metric}.label`)}
                  </th>
                ))}
                <th scope="col" className="pt-r">
                  {t('ranking.cols.rating')}
                </th>
              </tr>
            </thead>
            <tbody>
              {ranked.map((row, index) => (
                <tr key={row.facilityId}>
                  <td className="pt-r pt-num">{f.number(index + 1)}</td>
                  <td className="pt-ref">{row.facilityName}</td>
                  {ENGAGEMENT_METRICS.map((metric) => (
                    <td
                      key={metric}
                      data-label={tMetrics(`${metric}.label`)}
                      className="pt-r pt-num"
                    >
                      {f.number(row[metric])}
                    </td>
                  ))}
                  <td data-label={t('ranking.cols.rating')} className="pt-r pt-num">
                    {row.ratingAverage === null ? (
                      t('ranking.noRating')
                    ) : (
                      <>
                        {formatRatingAverage(row.ratingAverage, locale)}
                        <span className="pt-cell-sub">
                          {t('ranking.ratingCount', { count: row.ratingCount })}
                        </span>
                      </>
                    )}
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

/** What a plan without advanced insights sees where the portfolio would be. */
export function PortfolioLocked() {
  const t = useTranslations('operatorAnalytics.portfolio.locked')
  return (
    <LockedFeature index={1} titleId="portfolio-locked" title={t('title')} pitch={t('pitch')} />
  )
}
