import { Suspense } from 'react'
import { getTranslations } from 'next-intl/server'
import { PageHeader } from '@/components/PageHeader'
import { DateRangeControl } from '@/components/DateRangeControl'
import { Tabs } from '@/components/portal/Tabs'
import { AnalyticsTabBody } from '@/components/admin-analytics/AnalyticsTabBody'
import { AnalyticsTabSkeleton } from '@/components/admin-analytics/AnalyticsTabSkeleton'
import {
  ADMIN_ANALYTICS_TABS,
  DEFAULT_ADMIN_ANALYTICS_TAB,
  parseAdminAnalyticsTab,
  parseEngagementKind,
} from '@/lib/admin-analytics-schema'
import type { AdminAnalyticsTab, EngagementKind } from '@/lib/admin-analytics-schema'
import { buildQuery, requireSession } from '@/lib/dal'
import {
  DEFAULT_RANGE_PRESET,
  RANGE_PRESETS,
  parseRangePreset,
  resolveRange,
} from '@/lib/date-range'
import type { RangePreset } from '@/lib/date-range'

interface PageProps {
  searchParams: Promise<{ range?: string; tab?: string; kind?: string }>
}

export default async function AnalyticsPage({ searchParams }: PageProps) {
  await requireSession()
  const [t, tHub] = await Promise.all([
    getTranslations('insights.analytics'),
    getTranslations('adminAnalytics'),
  ])

  const params = await searchParams
  const preset = parseRangePreset(params.range)
  const tab = parseAdminAnalyticsTab(params.tab)
  const kind = tab === 'engagement' ? parseEngagementKind(params.kind) : undefined
  const range = resolveRange(preset)

  const href = (
    change: { tab?: AdminAnalyticsTab; kind?: EngagementKind | null; range?: RangePreset } = {},
  ) => {
    const nextTab = change.tab ?? tab
    const nextRange = change.range ?? preset
    const nextKind = change.kind === undefined ? kind : change.kind
    return buildQuery('/admin/analytics', {
      tab: nextTab === DEFAULT_ADMIN_ANALYTICS_TAB ? undefined : nextTab,
      range: nextRange === DEFAULT_RANGE_PRESET ? undefined : nextRange,
      kind: nextTab === 'engagement' ? (nextKind ?? undefined) : undefined,
    })
  }

  const rangeHrefs = Object.fromEntries(
    RANGE_PRESETS.map((p) => [p, href({ range: p })]),
  ) as Record<RangePreset, string>

  return (
    <div className="pt-page">
      <PageHeader
        title={t('title')}
        description={t('description')}
        actions={<DateRangeControl active={preset} hrefs={rangeHrefs} />}
      />

      <Tabs
        line
        label={tHub('tabs.label')}
        items={ADMIN_ANALYTICS_TABS.map((item) => ({
          href: href({ tab: item, kind: null }),
          label: tHub(`tabs.${item}`),
          active: item === tab,
        }))}
      />

      <Suspense key={`${tab}-${preset}-${kind ?? ''}`} fallback={<AnalyticsTabSkeleton />}>
        <AnalyticsTabBody tab={tab} range={range} kind={kind} hrefFor={href} />
      </Suspense>
    </div>
  )
}
