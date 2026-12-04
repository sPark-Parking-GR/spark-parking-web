import type {
  EngagementCounts,
  InsightsFunnel,
  InsightsSeriesPoint,
  OperatorAlert,
} from '@spark/types'
import { intlLocale } from './dashboard-format'

export type Delta =
  | { kind: 'none' }
  | { kind: 'new' }
  | { kind: 'flat' }
  | { kind: 'up'; percent: number }
  | { kind: 'down'; percent: number }

/** Change of `current` against `previous`; under half a percent counts as flat. */
export function computeDelta(current: number, previous: number): Delta {
  if (previous <= 0) return current > 0 ? { kind: 'new' } : { kind: 'none' }
  const percent = Math.round((Math.abs(current - previous) / previous) * 100)
  if (current === previous || percent === 0) return { kind: 'flat' }
  return current > previous ? { kind: 'up', percent } : { kind: 'down', percent }
}

/** "+12%" or "−8%" in the locale's digits; null when there is no percentage to show. */
export function formatDeltaPercent(delta: Delta, locale: string): string | null {
  if (delta.kind !== 'up' && delta.kind !== 'down') return null
  const formatted = new Intl.NumberFormat(intlLocale(locale), {
    style: 'percent',
    maximumFractionDigits: 0,
  }).format(delta.percent / 100)
  return `${delta.kind === 'up' ? '+' : '−'}${formatted}`
}

export const ENGAGEMENT_METRICS = [
  'impressions',
  'detailViews',
  'routeRequests',
  'saves',
  'bookings',
] as const satisfies readonly (keyof EngagementCounts)[]

export type EngagementMetric = (typeof ENGAGEMENT_METRICS)[number]

export const FUNNEL_STEPS = [
  'impressions',
  'detailViews',
  'routeRequests',
  'bookings',
] as const satisfies readonly (keyof InsightsFunnel)[]

export type FunnelStepKey = (typeof FUNNEL_STEPS)[number]

export interface FunnelStep {
  key: FunnelStepKey
  count: number
  /** 0 to 100, relative to the widest step; a non-empty step never vanishes. */
  widthPercent: number
  /** Share of the previous step that reached this one, 0 to 1; null for the first or after an empty step. */
  conversion: number | null
}

const MIN_VISIBLE_WIDTH = 2

export function funnelSteps(funnel: InsightsFunnel): FunnelStep[] {
  const widest = Math.max(...FUNNEL_STEPS.map((key) => funnel[key]))
  return FUNNEL_STEPS.map((key, index) => {
    const count = funnel[key]
    const previousKey = FUNNEL_STEPS[index - 1]
    const previous = previousKey === undefined ? null : funnel[previousKey]
    const raw = widest <= 0 ? 0 : (count / widest) * 100
    return {
      key,
      count,
      widthPercent: count > 0 ? Math.max(MIN_VISIBLE_WIDTH, Math.round(raw * 10) / 10) : 0,
      conversion: previous === null || previous <= 0 ? null : Math.min(1, count / previous),
    }
  })
}

/** Searches that ended in a booking, 0 to 1; null while nobody has seen the car park. */
export function overallConversion(funnel: InsightsFunnel): number | null {
  return funnel.impressions <= 0 ? null : Math.min(1, funnel.bookings / funnel.impressions)
}

export function dailyAverage(
  series: readonly InsightsSeriesPoint[],
  key: EngagementMetric,
): number {
  if (series.length === 0) return 0
  return series.reduce((sum, point) => sum + point[key], 0) / series.length
}

export const BENCHMARK_METRICS = [
  'impressions',
  'detailViews',
  'routeRequests',
  'bookings',
] as const satisfies readonly EngagementMetric[]

export type BenchmarkDirection = 'above' | 'below' | 'level'

export interface BenchmarkRow {
  metric: (typeof BENCHMARK_METRICS)[number]
  own: number
  area: number
  direction: BenchmarkDirection
  /** How far from the area average, in whole percent; null when the area has none to compare to. */
  percent: number | null
  /** 0 to 100 of the larger of the two, for the bars. */
  ownWidth: number
  areaWidth: number
}

const LEVEL_TOLERANCE = 0.05

export function benchmarkRows(
  series: readonly InsightsSeriesPoint[],
  areaAvg: EngagementCounts,
): BenchmarkRow[] {
  return BENCHMARK_METRICS.map((metric) => {
    const own = dailyAverage(series, metric)
    const area = areaAvg[metric]
    const widest = Math.max(own, area)
    const ratio = area > 0 ? own / area - 1 : null
    const direction: BenchmarkDirection =
      ratio === null
        ? own > 0
          ? 'above'
          : 'level'
        : Math.abs(ratio) < LEVEL_TOLERANCE
          ? 'level'
          : ratio > 0
            ? 'above'
            : 'below'
    return {
      metric,
      own,
      area,
      direction,
      percent: ratio === null ? null : Math.round(Math.abs(ratio) * 100),
      ownWidth: widest <= 0 ? 0 : Math.round((own / widest) * 1000) / 10,
      areaWidth: widest <= 0 ? 0 : Math.round((area / widest) * 1000) / 10,
    }
  })
}

export function hasAnyActivity(counts: EngagementCounts): boolean {
  return ENGAGEMENT_METRICS.some((key) => counts[key] > 0)
}

const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR
const WEEK = 7 * DAY

/** "5 minutes ago", "yesterday"; `now` is passed in so server and client agree on the text. */
export function formatRelativeTime(iso: string, now: Date, locale: string): string {
  const formatter = new Intl.RelativeTimeFormat(intlLocale(locale), { numeric: 'auto' })
  const elapsed = now.getTime() - new Date(iso).getTime()
  if (elapsed < MINUTE) return formatter.format(0, 'minute')
  if (elapsed < HOUR) return formatter.format(-Math.floor(elapsed / MINUTE), 'minute')
  if (elapsed < DAY) return formatter.format(-Math.floor(elapsed / HOUR), 'hour')
  if (elapsed < WEEK) return formatter.format(-Math.floor(elapsed / DAY), 'day')
  return formatter.format(-Math.floor(elapsed / WEEK), 'week')
}

export interface AlertFallbacks {
  facility: string
  unknown: string
}

export type AlertMessageParams = Record<string, string | number>

function text(value: string | number | null | undefined, fallback: string): string | number {
  return value === null || value === undefined || value === '' ? fallback : value
}

function count(value: string | number | null | undefined): number {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

/**
 * ICU parameters for an alert's message, read from its payload. Every key is optional: a
 * missing one degrades to a neutral word instead of failing the message. Keys used:
 * facilityName, rating, from, to, percent, count, metric, daysLeft, resource, limit.
 */
export function alertMessageParams(
  alert: Pick<OperatorAlert, 'payload'>,
  fallbacks: AlertFallbacks,
): AlertMessageParams {
  const { payload } = alert
  return {
    facility: text(payload['facilityName'], fallbacks.facility),
    rating: text(payload['rating'], fallbacks.unknown),
    from: text(payload['from'], fallbacks.unknown),
    to: text(payload['to'], fallbacks.unknown),
    percent: text(payload['percent'], fallbacks.unknown),
    total: count(payload['count']),
    metric: typeof payload['metric'] === 'string' ? payload['metric'] : 'other',
    days: count(payload['daysLeft']),
    resource: typeof payload['resource'] === 'string' ? payload['resource'] : 'other',
    limit: text(payload['limit'], fallbacks.unknown),
  }
}

export const ALERT_REMINDER_MAX = 3

/** Which reminder of a repeating alert this is (1 to 3), or null for an ordinary alert. */
export function alertReminder(alert: Pick<OperatorAlert, 'payload'>): number | null {
  const value = alert.payload['reminder']
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1) return null
  return Math.min(value, ALERT_REMINDER_MAX)
}

export function alertHref(
  alert: Pick<OperatorAlert, 'kind' | 'facilityId'>,
  billingEnabled: boolean,
): string | null {
  switch (alert.kind) {
    case 'LOW_REVIEW':
    case 'RATING_DROP':
    case 'REVIEW_EDITED_AFTER_REPLY':
      return '/dashboard/ratings'
    case 'VIEWS_DROP':
    case 'VIEWS_UP':
    case 'MILESTONE':
      return '/dashboard/insights'
    case 'TRIAL_ENDING':
    case 'TRIAL_EXPIRED':
    case 'QUOTA_REACHED':
      return billingEnabled ? '/dashboard/billing' : null
    case 'PENDING_VERIFICATION':
    case 'FACILITY_UNPUBLISHED':
      return alert.facilityId
        ? `/dashboard/facilities/${alert.facilityId}`
        : '/dashboard/facilities'
    case 'NO_TARIFF':
      return '/dashboard/tariffs'
  }
}
