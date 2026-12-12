import { Gauge, Star } from 'lucide-react'
import { getTranslations } from 'next-intl/server'
import type { InsightsOverview, OperatorAlertList } from '@spark/types'
import { OccupancyGauge } from '@/components/dashboard-overview/OccupancyGauge'
import { Card, CardHead } from '@/components/portal/Card'
import { LockedFeature } from '@/components/portal/LockedFeature'
import { StarRating } from '@/components/ratings/StarRating'
import type { Settled } from '@/lib/dashboard-overview-data'
import { formatRatingAverage } from '@/lib/ratings-format'
import { AlertsSection } from './AlertsSection'
import { BenchmarkCard } from './BenchmarkCard'
import { EngagementChart } from './EngagementChart'
import { EngagementTiles } from './EngagementTiles'
import { FunnelCard } from './FunnelCard'
import { WeeklySummary } from './WeeklySummary'

interface Props {
  overview: InsightsOverview
  alerts: Promise<Settled<OperatorAlertList>>
  locale: string
}

/** One car park's insights: the always-on numbers, then the plan-gated sections or their pitch. */
export async function InsightsView({ overview, alerts, locale }: Props) {
  const t = await getTranslations('businessInsights')
  const { rating, occupancy, series, funnel, benchmark } = overview
  const advanced = !overview.locked && series !== null && funnel !== null
  const occupancyDetail = occupancy
    ? t('occupancy.detail', { active: occupancy.activeBookings, capacity: occupancy.capacity })
    : null

  return (
    <div className="pt-col">
      <WeeklySummary last7={overview.last7} />
      <EngagementTiles
        today={overview.today}
        yesterday={overview.yesterday}
        last7={overview.last7}
      />

      <div className={occupancy ? 'pt-halves' : undefined}>
        <Card index={1} labelledBy="insights-rating-title">
          <CardHead
            flat
            titleId="insights-rating-title"
            icon={<Star size={20} strokeWidth={1.8} />}
            tone="amber"
            title={t('rating.title')}
            sub={t('rating.subtitle')}
          />
          <div className="pt-cbody pt-stack">
            <p className="pt-cluster">
              <b className="pt-num">{formatRatingAverage(rating.average, locale)}</b>
              <StarRating value={rating.average} large />
            </p>
            <p className="pt-muted">
              {rating.count === 0
                ? t('rating.none')
                : t('rating.summary', { count: rating.count, recent: rating.newLast30 })}
            </p>
          </div>
        </Card>
        {occupancy && occupancyDetail ? (
          <Card index={2} labelledBy="insights-occupancy-title">
            <CardHead
              flat
              titleId="insights-occupancy-title"
              icon={<Gauge size={20} strokeWidth={1.8} />}
              tone="cyan"
              title={t('occupancy.title')}
              sub={t('occupancy.subtitle')}
            />
            <div className="pt-cbody pt-cbody--center">
              <OccupancyGauge ratio={occupancy.ratio} detail={occupancyDetail} />
            </div>
          </Card>
        ) : null}
      </div>

      {advanced ? (
        <>
          <EngagementChart points={series} />
          <div className="pt-halves">
            <FunnelCard funnel={funnel} />
            <BenchmarkCard benchmark={benchmark} series={series} />
          </div>
        </>
      ) : (
        <>
          <LockedFeature
            index={2}
            titleId="insights-series-locked"
            title={t('locked.series.title')}
            pitch={t('locked.series.pitch')}
          />
          <div className="pt-halves">
            <LockedFeature
              index={3}
              titleId="insights-funnel-locked"
              title={t('locked.funnel.title')}
              pitch={t('locked.funnel.pitch')}
            />
            <LockedFeature
              index={4}
              titleId="insights-benchmark-locked"
              title={t('locked.benchmark.title')}
              pitch={t('locked.benchmark.pitch')}
            />
          </div>
        </>
      )}

      <AlertsSection alerts={alerts} now={overview.generatedAt} />
    </div>
  )
}
