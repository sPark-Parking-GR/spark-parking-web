import { Suspense } from 'react'
import { getTranslations } from 'next-intl/server'
import { TabError } from '@/components/admin-analytics/TabError'
import { AnalyticsTabSkeleton } from '@/components/admin-analytics/AnalyticsTabSkeleton'
import { DateRangeControl } from '@/components/DateRangeControl'
import { PageHeader } from '@/components/PageHeader'
import { Tabs } from '@/components/portal/Tabs'
import { rangeParams } from '@/lib/admin-analytics-load'
import { buildQuery } from '@/lib/dal'
import {
  DEFAULT_RANGE_PRESET,
  RANGE_PRESETS,
  parseRangePreset,
  resolveRange,
} from '@/lib/date-range'
import type { RangePreset, ResolvedRange } from '@/lib/date-range'
import { getMyActivity, getTeamPerformance } from '@/lib/operator-analytics-api'
import { loadOperatorSection } from '@/lib/operator-analytics-load'
import { parseAuditFilterParams, parseTeamActivityTab } from '@/lib/operator-analytics-schema'
import type { AuditFilterParams, TeamActivityTab } from '@/lib/operator-analytics-schema'
import { ActivityLog } from './ActivityLog'
import { MyActivityView } from './MyActivityView'
import { TeamPerformanceView } from './TeamPerformanceView'

export interface ActivitySearchParams {
  tab?: string
  range?: string
  operatorId?: string
  actorId?: string
  action?: string
  facilityId?: string
  from?: string
  to?: string
}

interface Props {
  /** `team` is the owner's view of everyone; `me` is the caller's own and never asks for more. */
  scope: 'team' | 'me'
  operatorId: string
  /** The tabs the plan serves for this scope, in display order; never empty. */
  tabs: readonly TeamActivityTab[]
  params: ActivitySearchParams
  basePath: string
}

async function PerformanceBody({
  scope,
  operatorId,
  range,
}: {
  scope: Props['scope']
  operatorId: string
  range: ResolvedRange
}) {
  const t = await getTranslations('operatorAnalytics')
  const query = { ...rangeParams(range), operatorId }
  if (scope === 'team') {
    const result = await loadOperatorSection(() => getTeamPerformance(query))
    return result.ok ? (
      <TeamPerformanceView performance={result.data} />
    ) : (
      <TabError title={t('tabs.performance')} message={t('errors.loadFailed')} />
    )
  }
  const result = await loadOperatorSection(() => getMyActivity(query))
  return result.ok ? (
    <MyActivityView activity={result.data} />
  ) : (
    <TabError title={t('tabs.performance')} message={t('errors.loadFailed')} />
  )
}

/** The performance and activity-log tabs, shared by the owner's team page and the personal one. */
export async function ActivityPage({ scope, operatorId, tabs, params, basePath }: Props) {
  const t = await getTranslations('operatorAnalytics')
  const tab = parseTeamActivityTab(params.tab, tabs) ?? tabs[0]
  const preset = parseRangePreset(params.range)
  const range = resolveRange(preset)
  const filters: AuditFilterParams = parseAuditFilterParams(params)

  const href = (change: { tab?: TeamActivityTab; range?: RangePreset } = {}) =>
    buildQuery(basePath, {
      tab: (change.tab ?? tab) === tabs[0] ? undefined : (change.tab ?? tab),
      range:
        (change.range ?? preset) === DEFAULT_RANGE_PRESET ? undefined : (change.range ?? preset),
      operatorId: params.operatorId,
    })

  const rangeHrefs = Object.fromEntries(
    RANGE_PRESETS.map((p) => [p, href({ range: p })]),
  ) as Record<RangePreset, string>

  return (
    <>
      <PageHeader
        title={scope === 'team' ? t('title') : t('myTitle')}
        description={scope === 'team' ? t('description') : t('myDescription')}
        actions={
          tab === 'performance' ? <DateRangeControl active={preset} hrefs={rangeHrefs} /> : null
        }
      />

      {tabs.length > 1 ? (
        <Tabs
          line
          label={t('tabs.label')}
          items={tabs.map((item) => ({
            href: href({ tab: item }),
            label: t(`tabs.${item}`),
            active: item === tab,
          }))}
        />
      ) : null}

      {tab === 'performance' ? (
        <Suspense key={`${tab}-${preset}`} fallback={<AnalyticsTabSkeleton />}>
          <PerformanceBody scope={scope} operatorId={operatorId} range={range} />
        </Suspense>
      ) : (
        <ActivityLog scope={scope} operatorId={operatorId} filters={filters} />
      )}
    </>
  )
}
