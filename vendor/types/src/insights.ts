/**
 * Business insights: the wire shapes of `/operator-insights/*`.
 *
 * Mirrored byte for byte between the api and web `vendor/types`.
 */

export const INSIGHTS_RANGE_DAYS = [7, 30, 90] as const

export type InsightsRangeDays = (typeof INSIGHTS_RANGE_DAYS)[number]

export const INSIGHTS_DEFAULT_DAYS: InsightsRangeDays = 30

/** The longest range a plan without `insights.advanced` may ask for. */
export const INSIGHTS_LOCKED_MAX_DAYS: InsightsRangeDays = 7

export const INSIGHTS_BENCHMARK_RADIUS_METERS = 3000

export interface EngagementCounts {
  impressions: number
  detailViews: number
  routeRequests: number
  saves: number
  bookings: number
}

export interface InsightsRating {
  average: number | null
  count: number
  newLast30: number
}

export interface InsightsOccupancy {
  activeBookings: number
  capacity: number
  ratio: number
}

export type InsightsSeriesPoint = { day: string } & EngagementCounts

export interface InsightsFunnel {
  impressions: number
  detailViews: number
  routeRequests: number
  bookings: number
}

export interface InsightsBenchmark {
  radiusMeters: typeof INSIGHTS_BENCHMARK_RADIUS_METERS
  areaCount: number
  areaAvg: EngagementCounts
}

export interface InsightsOverview {
  facilityId: string
  /** The plan lacks `insights.advanced`, or the trial has expired. */
  locked: boolean
  generatedAt: string
  /** Europe/Athens calendar day so far. */
  today: EngagementCounts
  yesterday: EngagementCounts
  /** Rolling seven days against the seven before them, for deltas. */
  last7: { current: EngagementCounts; previous: EngagementCounts }
  rating: InsightsRating
  /** null when the facility has no online quota. */
  occupancy: InsightsOccupancy | null
  /** `YYYY-MM-DD`, one point per day of the requested range; null when locked. */
  series: InsightsSeriesPoint[] | null
  /** Over the requested range; null when locked. */
  funnel: InsightsFunnel | null
  /** Per-facility daily average of the BUSINESS peers; null when locked or no peers. */
  benchmark: InsightsBenchmark | null
}

export const OPERATOR_ALERT_KINDS = [
  'LOW_REVIEW',
  'RATING_DROP',
  'VIEWS_DROP',
  'VIEWS_UP',
  'MILESTONE',
  'TRIAL_ENDING',
  'TRIAL_EXPIRED',
  'QUOTA_REACHED',
  'PENDING_VERIFICATION',
  'FACILITY_UNPUBLISHED',
  'NO_TARIFF',
  'REVIEW_EDITED_AFTER_REPLY',
] as const

export type OperatorAlertKind = (typeof OPERATOR_ALERT_KINDS)[number]

export const OPERATOR_ALERT_SEVERITIES = ['info', 'success', 'warning', 'critical'] as const

export type OperatorAlertSeverity = (typeof OPERATOR_ALERT_SEVERITIES)[number]

export type OperatorAlertPayload = Record<string, string | number | null>

export interface OperatorAlert {
  id: string
  kind: OperatorAlertKind
  severity: OperatorAlertSeverity
  facilityId: string | null
  payload: OperatorAlertPayload
  createdAt: string
  readAt: string | null
}

export interface OperatorAlertList {
  items: OperatorAlert[]
  unreadCount: number
}

export const OPERATOR_ALERTS_MAX_LIMIT = 50
