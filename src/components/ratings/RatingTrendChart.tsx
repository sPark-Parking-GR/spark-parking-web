'use client'

import { useLocale, useTranslations } from 'next-intl'
import { useState } from 'react'
import type { PointerEvent } from 'react'
import type { MonthlyRating } from '@spark/types'
import { ChartTip } from '@/components/portal/ChartTip'
import { nearestIndex, useChartSize } from '@/components/portal/use-chart-size'
import { intlLocale } from '@/lib/dashboard-format'
import { formatRatingAverage } from '@/lib/ratings-format'

interface Props {
  monthly: readonly MonthlyRating[]
}

const PAD_LEFT = 28
const PAD_RIGHT = 8
const PAD_TOP = 12
const PAD_BOTTOM = 26
const MIN_STARS = 1
const MAX_STARS = 5
const GRID = [1, 3, 5]
const LABEL_EVERY = 2

function geometry(width: number, height: number, count: number) {
  const innerWidth = Math.max(1, width - PAD_LEFT - PAD_RIGHT)
  const innerHeight = Math.max(1, height - PAD_TOP - PAD_BOTTOM)
  const xAt = (index: number) =>
    PAD_LEFT + (count <= 1 ? innerWidth / 2 : (index * innerWidth) / (count - 1))
  const yAt = (value: number) =>
    PAD_TOP + innerHeight - ((value - MIN_STARS) / (MAX_STARS - MIN_STARS)) * innerHeight
  return { innerWidth, xAt, yAt }
}

/** Consecutive months that have an average; a month with no reviews breaks the line. */
function segments(
  monthly: readonly MonthlyRating[],
  xAt: (index: number) => number,
  yAt: (value: number) => number,
): string[] {
  const paths: string[] = []
  let current = ''
  monthly.forEach((m, i) => {
    if (m.average === null) {
      if (current) paths.push(current)
      current = ''
      return
    }
    const point = `${xAt(i)},${yAt(m.average)}`
    current += current ? ` L${point}` : `M${point}`
  })
  if (current) paths.push(current)
  return paths
}

export function RatingTrendChart({ monthly }: Props) {
  const t = useTranslations('ratings.trend')
  const locale = useLocale()
  const [hover, setHover] = useState<number | null>(null)
  const [plotRef, { width, height }] = useChartSize()
  const { innerWidth, xAt, yAt } = geometry(width, height, monthly.length)

  const monthLabel = new Intl.DateTimeFormat(intlLocale(locale), {
    month: 'short',
    timeZone: 'UTC',
  })
  const monthLong = new Intl.DateTimeFormat(intlLocale(locale), {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  })
  const labelFor = (month: string, formatter: Intl.DateTimeFormat) =>
    formatter.format(new Date(`${month}-01T00:00:00Z`))

  const onMove = (e: PointerEvent<SVGSVGElement>) => {
    setHover(nearestIndex(e.clientX, e.currentTarget, width, PAD_LEFT, innerWidth, monthly.length))
  }

  const hovered = hover === null ? undefined : monthly[hover]
  const hoveredX = hover === null ? 0 : xAt(hover)

  return (
    <div ref={plotRef} className="pt-chart" data-state="data">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={t('chartLabel')}
        onPointerMove={onMove}
        onPointerDown={onMove}
        onPointerLeave={() => setHover(null)}
      >
        {GRID.map((value) => (
          <g key={value}>
            <line
              className={`pt-chart__gl${value === MIN_STARS ? ' is-base' : ''}`}
              x1={PAD_LEFT}
              x2={width - PAD_RIGHT}
              y1={yAt(value)}
              y2={yAt(value)}
            />
            <text x={PAD_LEFT - 8} y={yAt(value) + 4} textAnchor="end">
              {value}
            </text>
          </g>
        ))}
        {monthly.map((m, i) =>
          i % LABEL_EVERY === monthly.length % LABEL_EVERY ? (
            <text key={m.month} x={xAt(i)} y={height - 6} textAnchor="middle">
              {labelFor(m.month, monthLabel)}
            </text>
          ) : null,
        )}
        {segments(monthly, xAt, yAt).map((d) => (
          <path key={d} className="pt-chart__line" d={d} />
        ))}
        {monthly.map((m, i) =>
          m.average === null ? null : (
            <circle
              key={m.month}
              className="pt-chart__dot"
              r={hover === i ? 7 : 5}
              cx={xAt(i)}
              cy={yAt(m.average)}
            />
          ),
        )}
      </svg>
      {hovered ? (
        <ChartTip x={hoveredX}>
          <small>{labelFor(hovered.month, monthLong)}</small>
          <b>
            {hovered.average === null
              ? t('noReviews')
              : `${formatRatingAverage(hovered.average, locale)} · ${t('reviews', { count: hovered.count })}`}
          </b>
        </ChartTip>
      ) : null}
      <table className="pt-sr">
        <caption>{t('title')}</caption>
        <thead>
          <tr>
            <th scope="col">{t('month')}</th>
            <th scope="col">{t('average')}</th>
            <th scope="col">{t('count')}</th>
          </tr>
        </thead>
        <tbody>
          {monthly.map((m) => (
            <tr key={m.month}>
              <td>{labelFor(m.month, monthLong)}</td>
              <td>{formatRatingAverage(m.average, locale)}</td>
              <td>{m.count}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
