import { MapPin } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import type { CSSProperties } from 'react'
import type { InsightsBenchmark, InsightsSeriesPoint } from '@spark/types'
import { Card, CardHead } from '@/components/portal/Card'
import { intlLocale } from '@/lib/dashboard-format'
import { benchmarkRows } from '@/lib/insights-format'
import { useDashboardFormatters } from '@/lib/use-dashboard-formatters'

interface Props {
  benchmark: InsightsBenchmark | null
  series: readonly InsightsSeriesPoint[]
}

/** The car park's daily average next to the average of the bookable car parks around it. */
export function BenchmarkCard({ benchmark, series }: Props) {
  const t = useTranslations('businessInsights.benchmark')
  const tMetrics = useTranslations('businessInsights.metrics')
  const f = useDashboardFormatters()
  const locale = useLocale()
  const radiusKm = benchmark ? benchmark.radiusMeters / 1000 : 3
  const rows = benchmark ? benchmarkRows(series, benchmark.areaAvg) : []
  const perDay = new Intl.NumberFormat(intlLocale(locale), { maximumFractionDigits: 1 })

  return (
    <Card index={4} labelledBy="insights-benchmark-title">
      <CardHead
        flat
        titleId="insights-benchmark-title"
        icon={<MapPin size={20} strokeWidth={1.8} />}
        tone="cyan"
        title={t('title')}
        sub={
          benchmark
            ? t('subtitle', { count: benchmark.areaCount, radius: radiusKm })
            : t('subtitleNone', { radius: radiusKm })
        }
      />
      <div className="pt-cbody pt-stack">
        {benchmark === null ? (
          <p className="pt-muted">{t('unknown', { radius: radiusKm })}</p>
        ) : (
          rows.map((row) => (
            <div key={row.metric} className="pt-stack">
              <p>
                <b>{tMetrics(`${row.metric}.label`)}</b>{' '}
                <span className="pt-muted">
                  {row.percent === null || row.direction === 'level'
                    ? t(`direction.${row.direction}`)
                    : t(`directionBy.${row.direction}`, { percent: f.percent(row.percent / 100) })}
                </span>
              </p>
              <ul className="pt-meters pt-meters--labelled">
                <li>
                  <span>{t('you')}</span>
                  <span className="pt-meter" aria-hidden="true">
                    <i style={{ '--to': `${row.ownWidth}%` } as CSSProperties} />
                  </span>
                  <span>{t('perDay', { value: perDay.format(row.own) })}</span>
                </li>
                <li>
                  <span>{t('area')}</span>
                  <span className="pt-meter" aria-hidden="true">
                    <i style={{ '--to': `${row.areaWidth}%` } as CSSProperties} />
                  </span>
                  <span>{t('perDay', { value: perDay.format(row.area) })}</span>
                </li>
              </ul>
            </div>
          ))
        )}
      </div>
    </Card>
  )
}
