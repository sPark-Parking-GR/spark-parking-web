import {
  CalendarClock,
  Eye,
  Navigation,
  ParkingSquare,
  Repeat,
  Route,
  Users,
  UserPlus,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { NAV_SDK_MONTHLY_CAP } from '@spark/types'
import type {
  AdminEngagementStats,
  AdminFacilityStats,
  AdminSearchStats,
  AdminSubscriptionStats,
  AdminUserStats,
} from '@spark/types'
import type { ReactNode } from 'react'
import { StatCard } from '@/components/StatCard'
import type { StatTone } from '@/components/StatCard'
import type { AnalyticsLoad } from '@/lib/admin-analytics-load'
import type { AdminAnalyticsTab } from '@/lib/admin-analytics-schema'
import { useDashboardFormatters } from '@/lib/use-dashboard-formatters'
import { DeltaTrend } from './DeltaTrend'
import { NAV_SDK_WARN_RATIO } from './SearchView'

export interface OverviewData {
  users: AnalyticsLoad<AdminUserStats>
  facilities: AnalyticsLoad<AdminFacilityStats>
  engagement: AnalyticsLoad<AdminEngagementStats>
  subscriptions: AnalyticsLoad<AdminSubscriptionStats>
  search: AnalyticsLoad<AdminSearchStats>
}

interface Props {
  data: OverviewData
  /** Where a tile leads: the tab that holds the detail, keeping the chosen range. */
  tabHref: (tab: AdminAnalyticsTab) => string
}

interface Tile<T> {
  key: string
  icon: LucideIcon
  tone: StatTone
  load: AnalyticsLoad<T>
  value: (data: T) => string
  trend?: (data: T) => ReactNode
  warn?: (data: T) => boolean
}

function TileCard<T>({ tile, index, href }: { tile: Tile<T>; index: number; href: string }) {
  const t = useTranslations('adminAnalytics.overview')
  const { load } = tile
  return (
    <StatCard
      index={index}
      icon={tile.icon}
      tone={tile.tone}
      href={href}
      label={t(`kpi.${tile.key}.label`)}
      hint={t(`kpi.${tile.key}.hint`)}
      value={load.ok ? tile.value(load.data) : '—'}
      trend={load.ok ? tile.trend?.(load.data) : t('unavailable')}
      warn={load.ok ? (tile.warn?.(load.data) ?? false) : true}
    />
  )
}

/** One row of headline figures; each tile loads, or fails, on its own. */
export function OverviewView({ data, tabHref }: Props) {
  const t = useTranslations('adminAnalytics.overview')
  const f = useDashboardFormatters()

  const navRatio = (s: AdminSearchStats) =>
    s.navSdk.usedThisMonth / (s.navSdk.monthlyCap || NAV_SDK_MONTHLY_CAP)

  return (
    <section className="pt-kpis" aria-label={t('region')} data-count={8}>
      <TileCard
        index={0}
        href={tabHref('users')}
        tile={{
          key: 'riders',
          icon: Users,
          tone: 'blue',
          load: data.users,
          value: (s) => f.number(s.riders.total),
        }}
      />
      <TileCard
        index={1}
        href={tabHref('users')}
        tile={{
          key: 'newRiders',
          icon: UserPlus,
          tone: 'green',
          load: data.users,
          value: (s) => f.number(s.riders.newInRange),
          trend: (s) => (
            <DeltaTrend current={s.riders.newInRange} previous={s.riders.newInPreviousRange} />
          ),
        }}
      />
      <TileCard
        index={2}
        href={tabHref('users')}
        tile={{
          key: 'monthlyActive',
          icon: CalendarClock,
          tone: 'cyan',
          load: data.users,
          value: (s) => f.number(s.activeRiders.monthly),
        }}
      />
      <TileCard
        index={3}
        href={tabHref('facilities')}
        tile={{
          key: 'published',
          icon: ParkingSquare,
          tone: 'blue',
          load: data.facilities,
          value: (s) => f.number(s.published),
          trend: (s) => t('kpi.published.ofTotal', { total: f.number(s.total) }),
        }}
      />
      <TileCard
        index={4}
        href={tabHref('engagement')}
        tile={{
          key: 'impressions',
          icon: Eye,
          tone: 'violet',
          load: data.engagement,
          value: (s) => f.number(s.totals.impressions),
          trend: (s) => (
            <DeltaTrend current={s.totals.impressions} previous={s.previous.impressions} />
          ),
        }}
      />
      <TileCard
        index={5}
        href={tabHref('search')}
        tile={{
          key: 'routeRequests',
          icon: Route,
          tone: 'cyan',
          load: data.search,
          value: (s) => f.number(s.totals.routeRequests),
          trend: (s) => (
            <DeltaTrend current={s.totals.routeRequests} previous={s.previous.routeRequests} />
          ),
        }}
      />
      <TileCard
        index={6}
        href={tabHref('subscriptions')}
        tile={{
          key: 'operatorSubscriptions',
          icon: Repeat,
          tone: 'amber',
          load: data.subscriptions,
          value: (s) => f.number(s.operator.byStatus['ACTIVE'] ?? 0),
          trend: (s) =>
            t('kpi.operatorSubscriptions.recurring', {
              amount: f.money(s.operator.monthlyRecurringCents, s.currency),
            }),
        }}
      />
      <TileCard
        index={7}
        href={tabHref('search')}
        tile={{
          key: 'navStarts',
          icon: Navigation,
          tone: 'green',
          load: data.search,
          value: (s) =>
            t('kpi.navStarts.value', {
              used: f.number(s.navSdk.usedThisMonth),
              cap: f.number(s.navSdk.monthlyCap),
            }),
          trend: (s) => f.percent(Math.min(navRatio(s), 1)),
          warn: (s) => navRatio(s) >= NAV_SDK_WARN_RATIO,
        }}
      />
    </section>
  )
}
