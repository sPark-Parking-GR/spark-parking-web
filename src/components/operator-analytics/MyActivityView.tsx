import { useTranslations } from 'next-intl'
import type { MyActivity } from '@spark/types'
import { Notice } from '@/components/portal/Notice'
import { useDashboardFormatters } from '@/lib/use-dashboard-formatters'
import { ActivityKpis } from './ActivityKpis'
import { ActivitySeries } from './ActivitySeries'

/** The caller's own counts and series; nothing about anyone else is in the payload or the page. */
export function MyActivityView({ activity }: { activity: MyActivity }) {
  const t = useTranslations('operatorAnalytics.mine')
  const f = useDashboardFormatters()

  return (
    <>
      <Notice tone="info">
        {t('total')}: <b>{f.number(activity.total)}</b>
        {' · '}
        {activity.lastActiveAt
          ? t('lastActive', {
              when: f.dateTime(activity.lastActiveAt, { dateStyle: 'medium', timeStyle: 'short' }),
            })
          : t('neverActive')}
      </Notice>
      <ActivityKpis counts={activity.counts} />
      <ActivitySeries id="my-activity-series" series={activity.series} />
    </>
  )
}
