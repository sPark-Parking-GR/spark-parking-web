import { Bookmark, CalendarCheck, Navigation, Search, SquareParking } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { InsightsOverview } from '@spark/types'
import { StatCard } from '@/components/StatCard'
import type { StatTone } from '@/components/StatCard'
import { computeDelta, ENGAGEMENT_METRICS } from '@/lib/insights-format'
import type { EngagementMetric } from '@/lib/insights-format'
import { useDashboardFormatters } from '@/lib/use-dashboard-formatters'
import { DeltaPill } from './DeltaPill'

const TILES: Record<EngagementMetric, { icon: LucideIcon; tone: StatTone }> = {
  impressions: { icon: Search, tone: 'blue' },
  detailViews: { icon: SquareParking, tone: 'violet' },
  routeRequests: { icon: Navigation, tone: 'cyan' },
  saves: { icon: Bookmark, tone: 'amber' },
  bookings: { icon: CalendarCheck, tone: 'green' },
}

type Props = Pick<InsightsOverview, 'today' | 'yesterday' | 'last7'>

/** Today's engagement, each tile against yesterday and the last seven days against the seven before. */
export function EngagementTiles({ today, yesterday, last7 }: Props) {
  const t = useTranslations('businessInsights')
  const f = useDashboardFormatters()

  return (
    <section
      className="pt-kpis"
      aria-label={t('tiles.region')}
      data-count={ENGAGEMENT_METRICS.length}
    >
      {ENGAGEMENT_METRICS.map((metric, index) => (
        <StatCard
          key={metric}
          index={index}
          icon={TILES[metric].icon}
          tone={TILES[metric].tone}
          label={t(`metrics.${metric}.label`)}
          hint={t(`metrics.${metric}.hint`)}
          value={f.number(today[metric])}
          trend={
            <span className="pt-stack">
              <span className="pt-cluster">
                <DeltaPill delta={computeDelta(today[metric], yesterday[metric])} />
                <span>{t('tiles.vsYesterday', { count: yesterday[metric] })}</span>
              </span>
              <span className="pt-cluster">
                <span>{t('tiles.last7', { count: last7.current[metric] })}</span>
                <DeltaPill delta={computeDelta(last7.current[metric], last7.previous[metric])} />
              </span>
            </span>
          }
        />
      ))}
    </section>
  )
}
