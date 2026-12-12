import { useTranslations } from 'next-intl'
import { DeltaPill } from '@/components/insights/DeltaPill'
import { computeDelta } from '@/lib/insights-format'
import { useDashboardFormatters } from '@/lib/use-dashboard-formatters'

/** Change against the period before, with that period's figure for context. */
export function DeltaTrend({ current, previous }: { current: number; previous: number }) {
  const t = useTranslations('adminAnalytics.common')
  const f = useDashboardFormatters()
  return (
    <span className="pt-cluster">
      <DeltaPill delta={computeDelta(current, previous)} />
      <span>{t('previous', { count: f.number(previous) })}</span>
    </span>
  )
}
