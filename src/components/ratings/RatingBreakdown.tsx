import { BarChart3, MapPin, TrendingUp } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import type { CSSProperties } from 'react'
import type { RatingInsights, RatingSummary } from '@spark/types'
import { Card, CardHead } from '@/components/portal/Card'
import { useDashboardFormatters } from '@/lib/use-dashboard-formatters'
import { benchmarkView, distributionRows, formatRatingAverage } from '@/lib/ratings-format'
import { RatingTrendChart } from './RatingTrendChart'
import { StarRating } from './StarRating'

interface Props {
  summary: RatingSummary
  insights: RatingInsights
}

/** The `ratings.insights` sections: star distribution, per-amenity averages, trend and area benchmark. */
export function RatingBreakdown({ summary, insights }: Props) {
  const t = useTranslations('ratings')
  const tAmenities = useTranslations('amenities')
  const locale = useLocale()
  const f = useDashboardFormatters()
  const distribution = summary.distribution ? distributionRows(summary.distribution) : []
  const amenities = summary.amenities ?? []
  const benchmark = benchmarkView(summary.average, insights.benchmark)
  const hasTrend = insights.monthly.some((m) => m.average !== null)

  return (
    <>
      <div className="pt-halves">
        <Card index={2} labelledBy="ratings-distribution-title">
          <CardHead
            flat
            titleId="ratings-distribution-title"
            icon={<BarChart3 size={20} strokeWidth={1.8} />}
            tone="amber"
            title={t('distribution.title')}
            sub={t('distribution.subtitle')}
          />
          <div className="pt-cbody">
            <ul className="pt-meters">
              {distribution.map((row) => (
                <li key={row.stars}>
                  <span>{t('distribution.stars', { count: row.stars })}</span>
                  <span className="pt-meter" aria-hidden="true">
                    <i style={{ '--to': `${row.percent}%` } as CSSProperties} />
                  </span>
                  <span>
                    {f.number(row.count)} · {f.percent(row.percent / 100)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </Card>

        <Card index={3} labelledBy="ratings-amenities-title">
          <CardHead
            flat
            titleId="ratings-amenities-title"
            icon={<BarChart3 size={20} strokeWidth={1.8} />}
            tone="violet"
            title={t('amenities.title')}
            sub={t('amenities.subtitle')}
          />
          <div className="pt-cbody">
            {amenities.length === 0 ? (
              <p className="pt-muted">{t('amenities.empty')}</p>
            ) : (
              <ul className="pt-meters">
                {amenities.map((entry) => (
                  <li key={entry.amenity}>
                    <span>{tAmenities(`items.${entry.amenity}`)}</span>
                    <span className="pt-meter" aria-hidden="true">
                      <i style={{ '--to': `${(entry.average / 5) * 100}%` } as CSSProperties} />
                    </span>
                    <span>
                      {formatRatingAverage(entry.average, locale)} ·{' '}
                      {t('amenities.reviews', { count: entry.count })}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Card>
      </div>

      <div className="pt-halves">
        <Card index={4} labelledBy="ratings-trend-title">
          <CardHead
            flat
            titleId="ratings-trend-title"
            icon={<TrendingUp size={20} strokeWidth={1.8} />}
            tone="green"
            title={t('trend.title')}
            sub={t('trend.subtitle')}
          />
          <div className="pt-cbody pt-cbody--chart">
            {hasTrend ? (
              <RatingTrendChart monthly={insights.monthly} />
            ) : (
              <p className="pt-muted">{t('trend.empty')}</p>
            )}
          </div>
        </Card>

        <Card index={5} labelledBy="ratings-benchmark-title">
          <CardHead
            flat
            titleId="ratings-benchmark-title"
            icon={<MapPin size={20} strokeWidth={1.8} />}
            tone="cyan"
            title={t('benchmark.title')}
            sub={t('benchmark.subtitle', { radius: benchmark.radiusKm })}
          />
          <div className="pt-cbody pt-stack">
            {benchmark.direction === 'unknown' ? (
              <p className="pt-muted">{t('benchmark.unknown')}</p>
            ) : (
              <>
                <p>
                  {t(`benchmark.${benchmark.direction}`, {
                    own: formatRatingAverage(summary.average, locale),
                    area: formatRatingAverage(benchmark.areaAverage, locale),
                    count: benchmark.areaCount,
                    radius: benchmark.radiusKm,
                  })}
                </p>
                <StarRating value={benchmark.areaAverage} />
              </>
            )}
          </div>
        </Card>
      </div>
    </>
  )
}
