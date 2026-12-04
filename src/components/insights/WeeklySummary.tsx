import { Sparkles } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { InsightsOverview } from '@spark/types'
import { Card, CardHead } from '@/components/portal/Card'
import { computeDelta, hasAnyActivity } from '@/lib/insights-format'

/** The week in one plain sentence: what the platform showed the owner, in their own numbers. */
export function WeeklySummary({ last7 }: { last7: InsightsOverview['last7'] }) {
  const t = useTranslations('businessInsights.summary')
  const { current, previous } = last7
  const delta = computeDelta(current.impressions, previous.impressions)

  return (
    <Card index={0} labelledBy="insights-summary-title">
      <CardHead
        flat
        titleId="insights-summary-title"
        icon={<Sparkles size={20} strokeWidth={1.8} />}
        tone="pri"
        title={t('title')}
      />
      <div className="pt-cbody">
        <p>
          {hasAnyActivity(current)
            ? t('active', {
                impressions: current.impressions,
                views: current.detailViews,
                routes: current.routeRequests,
                bookings: current.bookings,
                trend:
                  delta.kind === 'up' || delta.kind === 'down' || delta.kind === 'new'
                    ? delta.kind
                    : 'none',
                percent: delta.kind === 'up' || delta.kind === 'down' ? delta.percent : 0,
              })
            : t('quiet')}
        </p>
      </div>
    </Card>
  )
}
