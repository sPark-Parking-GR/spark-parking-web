import { getTranslations } from 'next-intl/server'
import { ApiError } from '@/lib/api'
import {
  getAdminEngagementStats,
  getAdminFacilityStats,
  getAdminSearchStats,
  getAdminSubscriptionStats,
  getAdminUserStats,
} from '@/lib/admin-analytics-api'
import { loadAnalytics, rangeParams } from '@/lib/admin-analytics-load'
import { ENGAGEMENT_KINDS } from '@/lib/admin-analytics-schema'
import type { AdminAnalyticsTab, EngagementKind } from '@/lib/admin-analytics-schema'
import { getAnalyticsSummary, getRevenueSeries, getTopFacilities } from '@/lib/analytics-api'
import type { ResolvedRange } from '@/lib/date-range'
import { getSystemFeatures } from '@/lib/system-flags-api'
import type { TabItem } from '@/components/portal/Tabs'
import { EngagementView } from './EngagementView'
import { FacilitiesView } from './FacilitiesView'
import { OverviewView } from './OverviewView'
import { RevenueView } from './RevenueView'
import type { RevenueErrorKind } from './RevenueView'
import { SearchView } from './SearchView'
import { SubscriptionsView } from './SubscriptionsView'
import { TabError } from './TabError'
import { UsersView } from './UsersView'

const TOP_FACILITIES_LIMIT = 10

interface Props {
  tab: AdminAnalyticsTab
  range: ResolvedRange
  kind?: EngagementKind
  /** Link to this page with the chosen tab, range and kind changed as given. */
  hrefFor: (change: { tab?: AdminAnalyticsTab; kind?: EngagementKind | null }) => string
}

async function failed(tab: Exclude<AdminAnalyticsTab, 'overview' | 'revenue'>) {
  const t = await getTranslations('adminAnalytics')
  return <TabError title={t(`tabs.${tab}`)} message={t('common.loadError')} />
}

function revenueError(error: unknown): RevenueErrorKind {
  return error instanceof ApiError && error.status === 422 ? 'mixedCurrency' : 'unknown'
}

async function RevenueTab({ range }: { range: ResolvedRange }) {
  const { from, to, bucket } = range
  const [features, loaded] = await Promise.all([
    getSystemFeatures(),
    loadAnalytics(() =>
      Promise.all([
        getAnalyticsSummary({ from: from.toISOString(), to: to.toISOString() }),
        getRevenueSeries({ from: from.toISOString(), to: to.toISOString(), bucket }),
        getTopFacilities({
          from: from.toISOString(),
          to: to.toISOString(),
          limit: TOP_FACILITIES_LIMIT,
        }),
      ]),
    ),
  ])

  if (loaded.ok) {
    const [summary, series, topFacilities] = loaded.data
    return (
      <RevenueView
        summary={summary}
        series={series}
        topFacilities={topFacilities}
        error={null}
        billingEnabled={features.billing}
      />
    )
  }
  return (
    <RevenueView
      summary={null}
      series={null}
      topFacilities={null}
      error={revenueError(loaded.error)}
      billingEnabled={features.billing}
    />
  )
}

/** Fetches and renders the chosen tab; every failure stays inside the tab or the tile it belongs to. */
export async function AnalyticsTabBody({ tab, range, kind, hrefFor }: Props) {
  const params = rangeParams(range)

  switch (tab) {
    case 'overview': {
      const [users, facilities, engagement, subscriptions, search] = await Promise.all([
        loadAnalytics(() => getAdminUserStats(params)),
        loadAnalytics(() => getAdminFacilityStats(params)),
        loadAnalytics(() => getAdminEngagementStats(params)),
        loadAnalytics(() => getAdminSubscriptionStats(params)),
        loadAnalytics(() => getAdminSearchStats(params)),
      ])
      return (
        <OverviewView
          data={{ users, facilities, engagement, subscriptions, search }}
          tabHref={(target) => hrefFor({ tab: target })}
        />
      )
    }
    case 'users': {
      const result = await loadAnalytics(() => getAdminUserStats(params))
      return result.ok ? <UsersView stats={result.data} /> : failed('users')
    }
    case 'facilities': {
      const result = await loadAnalytics(() => getAdminFacilityStats(params))
      return result.ok ? <FacilitiesView stats={result.data} /> : failed('facilities')
    }
    case 'engagement': {
      const [t, result] = await Promise.all([
        getTranslations('adminAnalytics.engagement'),
        loadAnalytics(() => getAdminEngagementStats(params, kind)),
      ])
      if (!result.ok) return failed('engagement')
      const tKinds = await getTranslations('adminAnalytics.labels.facilityKind')
      const kindItems: TabItem[] = [
        { href: hrefFor({ kind: null }), label: t('allKinds'), active: kind === undefined },
        ...ENGAGEMENT_KINDS.map((k) => ({
          href: hrefFor({ kind: k }),
          label: tKinds(k),
          active: kind === k,
        })),
      ]
      return <EngagementView stats={result.data} kindItems={kindItems} />
    }
    case 'subscriptions': {
      const result = await loadAnalytics(() => getAdminSubscriptionStats(params))
      return result.ok ? <SubscriptionsView stats={result.data} /> : failed('subscriptions')
    }
    case 'search': {
      const result = await loadAnalytics(() => getAdminSearchStats(params))
      return result.ok ? <SearchView stats={result.data} /> : failed('search')
    }
    case 'revenue':
      return RevenueTab({ range })
  }
}
