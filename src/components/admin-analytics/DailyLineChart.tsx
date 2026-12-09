'use client'

import { ChartLine, Table2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useState } from 'react'
import type { PointerEvent } from 'react'
import { labelIndexes, niceMax, smoothPath } from '@/components/dashboard-overview/RevenueAreaChart'
import { Card, CardHead } from '@/components/portal/Card'
import { useDashboardFormatters } from '@/lib/use-dashboard-formatters'

export interface ChartSeries<K extends string> {
  key: K
  label: string
}

interface Props<K extends string> {
  id: string
  title: string
  sub?: string
  series: readonly ChartSeries<K>[]
  points: ReadonlyArray<{ day: string } & Record<K, number>>
  index?: number
}

const WIDTH = 600
const HEIGHT = 250
const PAD_L = 44
const PAD_R = 6
const PAD_TOP = 8
const PAD_BOTTOM = 26
const EMPTY_MAX = 10

/** Up to three daily series as lines (same drawing as the engagement chart), with the data as a table. */
export function DailyLineChart<K extends string>({
  id,
  title,
  sub,
  series,
  points,
  index = 2,
}: Props<K>) {
  const t = useTranslations('adminAnalytics.chart')
  const f = useDashboardFormatters()
  const [view, setView] = useState<'chart' | 'table'>('chart')
  const [hover, setHover] = useState<number | null>(null)

  const empty = points.every((p) => series.every((s) => p[s.key] === 0))
  const peak = Math.max(...points.flatMap((p) => series.map((s) => p[s.key])), 0)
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
    <Card index={index} labelledBy={id}>
      <CardHead flat titleId={id} title={title} sub={sub} actions={actions} />
      <div className="pt-cbody pt-cbody--chart">
        {series.length > 1 ? (
          <ul className="pt-chart__key">
            {series.map((s) => (
              <li key={s.key}>{s.label}</li>
            ))}
          </ul>
        ) : null}
        {view === 'table' ? (
          <div className="pt-tblbox pt-rise">
            <table>
              <caption className="pt-sr">{title}</caption>
              <thead>
                <tr>
                  <th scope="col">{t('date')}</th>
                  {series.map((s) => (
                    <th key={s.key} scope="col">
                      {s.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[...points].reverse().map((p) => (
                  <tr key={p.day}>
                    <td>{dayLong(p.day)}</td>
                    {series.map((s) => (
                      <td key={s.key}>{f.number(p[s.key])}</td>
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
              aria-label={t('chartLabel', { title })}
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
                : series.map((s, n) => (
                    <path
                      key={s.key}
                      className={`pt-chart__line${n > 0 ? ` pt-chart__line--${n + 1}` : ''}`}
                      d={smoothPath(points.map((p, i): [number, number] => [x(i), y(p[s.key])]))}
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
                {series.map((s) => (
                  <div key={s.key}>
                    {s.label}: <b>{f.number(hovered[s.key])}</b>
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
