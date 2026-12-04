'use client'

import { useLocale, useTranslations } from 'next-intl'
import { useState } from 'react'
import type { PointerEvent } from 'react'
import type { MonthlyRating } from '@spark/types'
import { intlLocale } from '@/lib/dashboard-format'
import { formatRatingAverage } from '@/lib/ratings-format'

interface Props {
  monthly: readonly MonthlyRating[]
}

const WIDTH = 600
const HEIGHT = 250
const PAD_LEFT = 28
const PAD_RIGHT = 8
const PAD_TOP = 12
const PAD_BOTTOM = 26
const MIN_STARS = 1
const MAX_STARS = 5
const GRID = [1, 3, 5]
const LABEL_EVERY = 2

const innerWidth = WIDTH - PAD_LEFT - PAD_RIGHT
const innerHeight = HEIGHT - PAD_TOP - PAD_BOTTOM

function xAt(index: number, count: number): number {
  return PAD_LEFT + (count <= 1 ? innerWidth / 2 : (index * innerWidth) / (count - 1))
}

function yAt(value: number): number {
  return PAD_TOP + innerHeight - ((value - MIN_STARS) / (MAX_STARS - MIN_STARS)) * innerHeight
}

/** Consecutive months that have an average; a month with no reviews breaks the line. */
function segments(monthly: readonly MonthlyRating[]): string[] {
  const paths: string[] = []
  let current = ''
  monthly.forEach((m, i) => {
    if (m.average === null) {
      if (current) paths.push(current)
      current = ''
      return
    }
    const point = `${xAt(i, monthly.length)},${yAt(m.average)}`
    current += current ? ` L${point}` : `M${point}`
  })
  if (current) paths.push(current)
  return paths
}

export function RatingTrendChart({ monthly }: Props) {
  const t = useTranslations('ratings.trend')
  const locale = useLocale()
  const [hover, setHover] = useState<number | null>(null)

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
    const rect = e.currentTarget.getBoundingClientRect()
    const scale = rect.width > 0 ? WIDTH / rect.width : 1
    const px = (e.clientX - rect.left) * scale
    const index = Math.round(((px - PAD_LEFT) / innerWidth) * (monthly.length - 1))
    setHover(Math.max(0, Math.min(monthly.length - 1, index)))
  }

  const hovered = hover === null ? undefined : monthly[hover]
  const hoveredX = hover === null ? 0 : xAt(hover, monthly.length)

  return (
    <div className="pt-chart" data-state="data">
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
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
              x2={WIDTH - PAD_RIGHT}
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
            <text key={m.month} x={xAt(i, monthly.length)} y={HEIGHT - 6} textAnchor="middle">
              {labelFor(m.month, monthLabel)}
            </text>
          ) : null,
        )}
        {segments(monthly).map((d) => (
          <path key={d} className="pt-chart__line" d={d} />
        ))}
        {monthly.map((m, i) =>
          m.average === null ? null : (
            <circle
              key={m.month}
              className="pt-chart__dot"
              r={hover === i ? 7 : 5}
              cx={xAt(i, monthly.length)}
              cy={yAt(m.average)}
            />
          ),
        )}
      </svg>
      {hovered ? (
        <div
          className="pt-chart__tip"
          style={{
            left: `clamp(0px, calc(${(hoveredX / WIDTH) * 100}% - 70px), calc(100% - 150px))`,
            top: 0,
          }}
          aria-hidden="true"
        >
          <small>{labelFor(hovered.month, monthLong)}</small>
          <b>
            {hovered.average === null
              ? t('noReviews')
              : `${formatRatingAverage(hovered.average, locale)} · ${t('reviews', { count: hovered.count })}`}
          </b>
        </div>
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
