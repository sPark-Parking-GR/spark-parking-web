import { describe, expect, it } from 'vitest'
import type { EngagementCounts, InsightsSeriesPoint } from '@spark/types'
import {
  alertHref,
  alertMessageParams,
  alertReminder,
  benchmarkRows,
  computeDelta,
  dailyAverage,
  formatDeltaPercent,
  formatRelativeTime,
  funnelSteps,
  overallConversion,
} from './insights-format'

describe('computeDelta', () => {
  it('measures a rise and a fall against the earlier period', () => {
    expect(computeDelta(150, 100)).toEqual({ kind: 'up', percent: 50 })
    expect(computeDelta(75, 100)).toEqual({ kind: 'down', percent: 25 })
  })

  it('has nothing to compare when both periods are empty', () => {
    expect(computeDelta(0, 0)).toEqual({ kind: 'none' })
  })

  it('calls growth from zero new instead of infinite', () => {
    expect(computeDelta(12, 0)).toEqual({ kind: 'new' })
  })

  it('reports a drop to zero as a full fall', () => {
    expect(computeDelta(0, 40)).toEqual({ kind: 'down', percent: 100 })
  })

  it('treats equal numbers and sub-percent wobble as flat', () => {
    expect(computeDelta(10, 10)).toEqual({ kind: 'flat' })
    expect(computeDelta(1001, 1000)).toEqual({ kind: 'flat' })
  })
})

describe('formatDeltaPercent', () => {
  it('signs the percentage with a real minus', () => {
    expect(formatDeltaPercent({ kind: 'up', percent: 12 }, 'en')).toBe('+12%')
    expect(formatDeltaPercent({ kind: 'down', percent: 8 }, 'en')).toBe('−8%')
  })

  it('has no percentage for the cases without one', () => {
    for (const kind of ['none', 'new', 'flat'] as const) {
      expect(formatDeltaPercent({ kind }, 'en')).toBeNull()
    }
  })
})

describe('funnel', () => {
  const funnel = { impressions: 1000, detailViews: 250, routeRequests: 50, bookings: 5 }

  it('converts each step from the one above and sizes bars by the widest', () => {
    const steps = funnelSteps(funnel)
    expect(steps.map((s) => s.conversion)).toEqual([null, 0.25, 0.2, 0.1])
    expect(steps.map((s) => s.widthPercent)).toEqual([100, 25, 5, 2])
  })

  it('has no conversion after an empty step and draws no bar for zero', () => {
    const steps = funnelSteps({ impressions: 10, detailViews: 0, routeRequests: 0, bookings: 0 })
    expect(steps.map((s) => s.conversion)).toEqual([null, 0, null, null])
    expect(steps.map((s) => s.widthPercent)).toEqual([100, 0, 0, 0])
  })

  it('survives an all-zero funnel', () => {
    const steps = funnelSteps({ impressions: 0, detailViews: 0, routeRequests: 0, bookings: 0 })
    expect(steps.every((s) => s.widthPercent === 0 && s.conversion === null)).toBe(true)
  })

  it('never reports more than everyone moving on', () => {
    const steps = funnelSteps({ impressions: 10, detailViews: 4, routeRequests: 2, bookings: 9 })
    expect(steps[3]?.conversion).toBe(1)
  })

  it('measures overall conversion from searches to bookings', () => {
    expect(overallConversion(funnel)).toBe(0.005)
    expect(overallConversion({ ...funnel, impressions: 0 })).toBeNull()
  })
})

const counts = (over: Partial<EngagementCounts> = {}): EngagementCounts => ({
  impressions: 0,
  detailViews: 0,
  routeRequests: 0,
  saves: 0,
  bookings: 0,
  ...over,
})
const day = (n: number, over: Partial<EngagementCounts>): InsightsSeriesPoint => ({
  day: `2026-12-0${n}`,
  ...counts(over),
})

describe('benchmark', () => {
  const series = [day(1, { impressions: 100 }), day(2, { impressions: 300 })]

  it('averages the series per day', () => {
    expect(dailyAverage(series, 'impressions')).toBe(200)
    expect(dailyAverage([], 'impressions')).toBe(0)
  })

  it('says how far above or below the area, and level within five percent', () => {
    const rows = benchmarkRows(
      series,
      counts({ impressions: 100, detailViews: 0, routeRequests: 0 }),
    )
    const impressions = rows.find((r) => r.metric === 'impressions')
    expect(impressions).toMatchObject({
      direction: 'above',
      percent: 100,
      ownWidth: 100,
      areaWidth: 50,
    })
    expect(benchmarkRows(series, counts({ impressions: 205 }))[0]).toMatchObject({
      direction: 'level',
    })
    expect(benchmarkRows(series, counts({ impressions: 400 }))[0]).toMatchObject({
      direction: 'below',
      percent: 50,
    })
  })

  it('has no percentage when the area has none', () => {
    expect(benchmarkRows(series, counts())[0]).toMatchObject({ direction: 'above', percent: null })
    expect(benchmarkRows([], counts())[0]).toMatchObject({ direction: 'level', percent: null })
  })
})

describe('formatRelativeTime', () => {
  const now = new Date('2026-12-04T12:00:00Z')
  it('speaks in the nearest unit', () => {
    expect(formatRelativeTime('2026-12-04T11:55:00Z', now, 'en')).toBe('5 minutes ago')
    expect(formatRelativeTime('2026-12-04T09:00:00Z', now, 'en')).toBe('3 hours ago')
    expect(formatRelativeTime('2026-12-01T12:00:00Z', now, 'en')).toBe('3 days ago')
    expect(formatRelativeTime('2026-11-13T12:00:00Z', now, 'en')).toBe('3 weeks ago')
  })
  it('says now for something just created', () => {
    expect(formatRelativeTime('2026-12-04T11:59:40Z', now, 'en')).toBe('this minute')
  })
})

describe('alert helpers', () => {
  const fallbacks = { facility: 'Your car park', unknown: '—' }

  it('reads message parameters off the payload, with neutral fallbacks', () => {
    expect(
      alertMessageParams(
        {
          payload: {
            facilityName: 'Agora',
            percent: 31,
            daysLeft: 3,
            metric: 'bookings',
            count: 100,
          },
        },
        fallbacks,
      ),
    ).toMatchObject({ facility: 'Agora', percent: 31, days: 3, metric: 'bookings', total: 100 })
    expect(alertMessageParams({ payload: {} }, fallbacks)).toMatchObject({
      facility: 'Your car park',
      rating: '—',
      days: 0,
      total: 0,
      metric: 'other',
      resource: 'other',
    })
  })

  it('links billing alerts only while billing is reachable', () => {
    expect(alertHref({ kind: 'TRIAL_ENDING', facilityId: null }, true)).toBe('/dashboard/billing')
    expect(alertHref({ kind: 'TRIAL_ENDING', facilityId: null }, false)).toBeNull()
    expect(alertHref({ kind: 'NO_TARIFF', facilityId: 'f1' }, false)).toBe('/dashboard/tariffs')
    expect(alertHref({ kind: 'FACILITY_UNPUBLISHED', facilityId: 'f1' }, false)).toBe(
      '/dashboard/facilities/f1',
    )
    expect(alertHref({ kind: 'LOW_REVIEW', facilityId: 'f1' }, false)).toBe('/dashboard/ratings')
    expect(alertHref({ kind: 'REVIEW_EDITED_AFTER_REPLY', facilityId: 'f1' }, false)).toBe(
      '/dashboard/ratings',
    )
  })
})

describe('alertReminder', () => {
  it.each([
    [1, 1],
    [3, 3],
    [7, 3],
  ])('reads reminder %s as %s', (reminder, expected) => {
    expect(alertReminder({ payload: { reminder } })).toBe(expected)
  })

  it.each([
    [{}],
    [{ reminder: '2' }],
    [{ reminder: 0 }],
    [{ reminder: 1.5 }],
    [{ reminder: null }],
  ])('ignores %j', (payload) => {
    expect(alertReminder({ payload })).toBeNull()
  })
})
