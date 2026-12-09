import {
  Compass,
  Navigation,
  Route,
  SearchX,
  Search,
  TextCursorInput,
  UserPlus,
  MapPin,
} from 'lucide-react'
import { useTranslations } from 'next-intl'
import { NAV_SDK_MONTHLY_CAP } from '@spark/types'
import type { AdminSearchStats, PlatformActivityMetric } from '@spark/types'
import type { CSSProperties } from 'react'
import { EmptyState } from '@/components/EmptyState'
import { StatCard } from '@/components/StatCard'
import type { StatTone } from '@/components/StatCard'
import type { LucideIcon } from 'lucide-react'
import { Card, CardHead } from '@/components/portal/Card'
import { Notice } from '@/components/portal/Notice'
import { TableCard } from '@/components/portal/TableCard'
import { useDashboardFormatters } from '@/lib/use-dashboard-formatters'
import { DailyLineChart } from './DailyLineChart'
import { DeltaTrend } from './DeltaTrend'

export const NAV_SDK_WARN_RATIO = 0.8
export const HEATMAP_ROWS = 20

const TILES: Array<{
  metric: Extract<
    PlatformActivityMetric,
    | 'searches'
    | 'searchesZeroResults'
    | 'autocompleteQueries'
    | 'routeRequests'
    | 'etaBatchRequests'
    | 'navStarts'
    | 'mobileSignUps'
  >
  icon: LucideIcon
  tone: StatTone
}> = [
  { metric: 'searches', icon: Search, tone: 'blue' },
  { metric: 'searchesZeroResults', icon: SearchX, tone: 'amber' },
  { metric: 'autocompleteQueries', icon: TextCursorInput, tone: 'violet' },
  { metric: 'routeRequests', icon: Route, tone: 'cyan' },
  { metric: 'etaBatchRequests', icon: Compass, tone: 'cyan' },
  { metric: 'navStarts', icon: Navigation, tone: 'green' },
  { metric: 'mobileSignUps', icon: UserPlus, tone: 'blue' },
]

const CHART_METRICS = ['searches', 'routeRequests', 'navStarts'] as const

export function SearchView({ stats }: { stats: AdminSearchStats }) {
  const t = useTranslations('adminAnalytics.search')
  const f = useDashboardFormatters()
  const { usedThisMonth } = stats.navSdk
  const cap = stats.navSdk.monthlyCap || NAV_SDK_MONTHLY_CAP
  const ratio = usedThisMonth / cap
  const warn = ratio >= NAV_SDK_WARN_RATIO
  const cells = stats.heatmap.slice(0, HEATMAP_ROWS)

  return (
    <>
      <div className="pt-kpis" data-count={TILES.length}>
        {TILES.map(({ metric, icon, tone }, index) => (
          <StatCard
            key={metric}
            index={index}
            icon={icon}
            tone={tone}
            label={t(`metrics.${metric}.label`)}
            hint={t(`metrics.${metric}.hint`)}
            value={f.number(stats.totals[metric])}
            trend={<DeltaTrend current={stats.totals[metric]} previous={stats.previous[metric]} />}
          />
        ))}
      </div>

      <div className="pt-halves">
        <DailyLineChart
          id="search-series"
          title={t('series.title')}
          sub={t('series.subtitle')}
          series={CHART_METRICS.map((key) => ({ key, label: t(`metrics.${key}.label`) }))}
          points={stats.series}
          index={7}
        />

        <Card index={8} labelledBy="search-nav-sdk">
          <CardHead
            flat
            titleId="search-nav-sdk"
            icon={<Navigation size={20} strokeWidth={1.8} />}
            tone={warn ? 'warn' : 'green'}
            title={t('navSdk.title')}
            sub={t('navSdk.subtitle')}
          />
          <div className="pt-cbody pt-stack">
            <ul className="pt-meters pt-meters--labelled">
              <li>
                <span>{t('navSdk.used')}</span>
                <span
                  className="pt-meter"
                  role="meter"
                  aria-label={t('navSdk.title')}
                  aria-valuemin={0}
                  aria-valuemax={cap}
                  aria-valuenow={Math.min(usedThisMonth, cap)}
                >
                  <i style={{ '--to': `${Math.min(100, ratio * 100)}%` } as CSSProperties} />
                </span>
                <span>
                  {f.number(usedThisMonth)} / {f.number(cap)} · {f.percent(Math.min(ratio, 1))}
                </span>
              </li>
            </ul>
            {warn ? (
              <Notice tone="warn" title={t('navSdk.warnTitle')}>
                {t('navSdk.warnMessage', { percent: f.percent(ratio) })}
              </Notice>
            ) : null}
          </div>
        </Card>
      </div>

      <TableCard
        title={t('heatmap.title')}
        titleId="search-heatmap"
        sub={t('heatmap.subtitle', { count: f.number(cells.length) })}
        icon={<MapPin size={20} strokeWidth={1.8} />}
        tone="blue"
      >
        {cells.length === 0 ? (
          <EmptyState
            variant="inset"
            title={t('heatmap.emptyTitle')}
            message={t('heatmap.emptyMessage')}
          />
        ) : (
          <table className="pt-tbl pt-tbl--stack">
            <thead>
              <tr>
                <th scope="col" className="pt-r">
                  {t('heatmap.cols.rank')}
                </th>
                <th scope="col">{t('heatmap.cols.cell')}</th>
                <th scope="col" className="pt-c-opt">
                  {t('heatmap.cols.centre')}
                </th>
                <th scope="col" className="pt-r">
                  {t('heatmap.cols.searches')}
                </th>
                <th scope="col" className="pt-r">
                  {t('heatmap.cols.zero')}
                </th>
                <th scope="col" className="pt-r">
                  {t('heatmap.cols.zeroRate')}
                </th>
              </tr>
            </thead>
            <tbody>
              {cells.map((cell, i) => (
                <tr key={cell.geohash}>
                  <td className="pt-r pt-num">{i + 1}</td>
                  <td className="pt-ref pt-mono">{cell.geohash}</td>
                  <td data-label={t('heatmap.cols.centre')} className="pt-c-opt pt-num">
                    {cell.lat.toFixed(4)}, {cell.lng.toFixed(4)}
                  </td>
                  <td data-label={t('heatmap.cols.searches')} className="pt-r pt-num">
                    {f.number(cell.searches)}
                  </td>
                  <td data-label={t('heatmap.cols.zero')} className="pt-r pt-num">
                    {f.number(cell.zeroResults)}
                  </td>
                  <td data-label={t('heatmap.cols.zeroRate')} className="pt-r pt-num">
                    {cell.searches > 0 ? f.percent(cell.zeroResults / cell.searches) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </TableCard>
    </>
  )
}
