'use client'

import { ChartLine, Table2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useState } from 'react'
import type { PointerEvent } from 'react'
import type { InsightsSeriesPoint } from '@spark/types'
import { labelIndexes, niceMax, smoothPath } from '@/components/dashboard-overview/RevenueAreaChart'
import { Card, CardHead } from '@/components/portal/Card'
import { useDashboardFormatters } from '@/lib/use-dashboard-formatters'

interface Props {
  points: InsightsSeriesPoint[]
}

const SERIES = ['impressions', 'detailViews', 'routeRequests'] as const

const WIDTH = 600
const HEIGHT = 250
const PAD_L = 44
const PAD_R = 6
const PAD_TOP = 8
const PAD_BOTTOM = 26
const EMPTY_MAX = 10

/** Daily searches, page views and direction requests as lines, with the same data as a table. */
export function EngagementChart({ points }: Props) {
  const t = useTranslations('businessInsights.chart')
  const tMetrics = useTranslations('businessInsights.metrics')
  const f = useDashboardFormatters()
  const [view, setView] = useState<'chart' | 'table'>('chart')
  const [hover, setHover] = useState<number | null>(null)

  const empty = points.every((p) => SERIES.every((key) => p[key] === 0))
  const peak = Math.max(...points.flatMap((p) => SERIES.map((key) => p[key])), 0)
  const max = empty ? EMPTY_MAX : niceMax(peak * 1.08)
  const iw = WIDTH - PAD_L - PAD_R
  const ih = HEIGHT - PAD_BOTTOM - PAD_TOP
  const x = (i: number) => PAD_L + (points.length <= 1 ? iw / 2 : (i * iw) / (points.length - 1))
  const y = (v: number) => PAD_TOP + ih - (v / max) * ih
  const dayLong = (day: string) =>
    f.dateTime(`${day}T00:00:00Z`, { dateStyle: 'medium', timeZone: 'UTC' })
  const dayShort = (day: string) =>
    f.dateTime(`${day}T00:00:00Z`, { day: 'numeric', month: 'short', timeZone: 'UTC' })

  const onMove = (e: PointerEvent<SVGSVGElement>) => {
    if (points.length === 0 || empty) return
    const rect = e.currentTarget.getBoundingClientRect()
    const px = (e.clientX - rect.left) * (rect.width > 0 ? WIDTH / rect.width : 1)
    const idx = Math.round(((px - PAD_L) / iw) * (points.length - 1))
    setHover(Math.max(0, Math.min(points.length - 1, idx)))
  }
  const hovered = hover === null ? undefined : points[hover]

  const actions = (
    <div className="pt-mseg" role="group" aria-label={t('viewAs')}>
      <button
        type="button"
        aria-pressed={view === 'chart'}
        aria-label={t('asChart')}
        data-tooltip={t('asChart')}
        data-tooltip-pos="bottom"
        onClick={() => setView('chart')}
      >
        <ChartLine size={16} strokeWidth={1.8} aria-hidden="true" />
      </button>
      <button
        type="button"
        aria-pressed={view === 'table'}
        aria-label={t('asTable')}
        data-tooltip={t('asTable')}
        data-tooltip-pos="bottom"
        onClick={() => setView('table')}
      >
        <Table2 size={16} strokeWidth={1.8} aria-hidden="true" />
      </button>
    </div>
  )

  return (
    <Card index={2} labelledBy="insights-series-title">
      <CardHead
        flat
        titleId="insights-series-title"
        title={t('title')}
        sub={t('subtitle')}
        actions={actions}
      />
      <div className="pt-cbody pt-cbody--chart">
        <ul className="pt-chart__key">
          {SERIES.map((key) => (
            <li key={key}>{tMetrics(`${key}.label`)}</li>
          ))}
        </ul>
        {view === 'table' ? (
          <div className="pt-tblbox pt-rise">
            <table>
              <caption className="pt-sr">{t('title')}</caption>
              <thead>
                <tr>
                  <th scope="col">{t('date')}</th>
                  {SERIES.map((key) => (
                    <th key={key} scope="col">
                      {tMetrics(`${key}.label`)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[...points].reverse().map((p) => (
                  <tr key={p.day}>
                    <td>{dayLong(p.day)}</td>
                    {SERIES.map((key) => (
                      <td key={key}>{f.number(p[key])}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div
            className={`pt-chart pt-rise${empty ? ' is-dim' : ''}`}
            data-state={empty ? 'empty' : 'data'}
          >
            <svg
              viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
              role="img"
              aria-label={t('chartLabel')}
              onPointerMove={onMove}
              onPointerDown={onMove}
              onPointerLeave={() => setHover(null)}
            >
              {[0, max / 2, max].map((v, k) => (
                <g key={k}>
                  <line
                    className={`pt-chart__gl${k === 0 ? ' is-base' : ''}`}
                    x1={PAD_L}
                    x2={WIDTH - PAD_R}
                    y1={y(v)}
                    y2={y(v)}
                  />
                  <text x={PAD_L - 10} y={y(v) + 4} textAnchor="end">
                    {f.number(v)}
                  </text>
                </g>
              ))}
              {labelIndexes(points.length, WIDTH).map((i, k, all) => {
                const p = points[i]
                if (!p) return null
                return (
                  <text
                    key={i}
                    x={x(i)}
                    y={HEIGHT - 6}
                    textAnchor={k === 0 ? 'start' : k === all.length - 1 ? 'end' : 'middle'}
                  >
                    {dayShort(p.day)}
                  </text>
                )
              })}
              {empty
                ? null
                : SERIES.map((key, n) => (
                    <path
                      key={key}
                      className={`pt-chart__line${n > 0 ? ` pt-chart__line--${n + 1}` : ''}`}
                      d={smoothPath(points.map((p, i): [number, number] => [x(i), y(p[key])]))}
                    />
                  ))}
              {empty || hover === null ? null : (
                <line
                  className="pt-chart__xh"
                  x1={x(hover)}
                  x2={x(hover)}
                  y1={PAD_TOP}
                  y2={PAD_TOP + ih}
                />
              )}
            </svg>
            {hovered && hover !== null ? (
              <div
                className="pt-chart__tip"
                style={{ left: Math.min(Math.max(0, x(hover) + 12), WIDTH - 170), top: 0 }}
                aria-hidden="true"
              >
                <small>{dayLong(hovered.day)}</small>
                {SERIES.map((key) => (
                  <div key={key}>
                    {tMetrics(`${key}.label`)}: <b>{f.number(hovered[key])}</b>
                  </div>
                ))}
              </div>
            ) : null}
            {empty ? (
              <div className="pt-chart__empty pt-rise" role="status">
                <span className="pt-state__ic pt-state__ic--sm" aria-hidden="true">
                  <ChartLine size={22} strokeWidth={1.8} />
                </span>
                <b>{t('emptyTitle')}</b>
                <p>{t('emptyMessage')}</p>
              </div>
            ) : null}
          </div>
        )}
      </div>
    </Card>
  )
}
