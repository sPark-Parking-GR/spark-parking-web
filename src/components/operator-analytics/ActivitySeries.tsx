import { useTranslations } from 'next-intl'
import type { TeamActivitySeriesPoint } from '@spark/types'
import { DailyLineChart } from '@/components/admin-analytics/DailyLineChart'
import { ACTIVITY_GROUPS, groupActivitySeries } from '@/lib/operator-analytics-format'

/** The daily counts as three lines: desk work, cancellations and refunds, replies and edits. */
export function ActivitySeries({
  id,
  series,
}: {
  id: string
  series: readonly TeamActivitySeriesPoint[]
}) {
  const t = useTranslations('operatorAnalytics')
  return (
    <DailyLineChart
      id={id}
      title={t('series.title')}
      sub={t('series.subtitle')}
      series={ACTIVITY_GROUPS.map((group) => ({ key: group.key, label: t(`groups.${group.key}`) }))}
      points={groupActivitySeries(series)}
      index={7}
    />
  )
}
