/**
 * Analytics hub: the wire shapes of `/admin/analytics/*` (platform), `/operator-insights/portfolio`
 * and `/operator-analytics/*` (owners and staff).
 *
 * Mirrored byte for byte between the api and web `vendor/types`.
 */
import type { EngagementCounts, InsightsSeriesPoint } from './insights'

// ─── Which analytics sections a subscription plan serves, to its owners and to its staff ───

export const ANALYTICS_SECTIONS = [
  /** Per-facility engagement tiles, series, funnel, benchmark and alerts. */
  'facilityInsights',
  /** All facilities of the operator added together (also needs `insights.advanced`). */
  'portfolio',
  'ratings',
  /** Booking revenue and occupancy. Also gated by the billing system flag. */
  'revenue',
  /** Per-member action counts for the whole team. Owner only. */
  'teamPerformance',
  /** The operator's own scoped audit feed. Owner only. */
  'teamAudit',
  /** The caller's own action counts and audit feed. Staff only. */
  'myActivity',
] as const

export type AnalyticsSection = (typeof ANALYTICS_SECTIONS)[number]

export const ANALYTICS_AUDIENCES = ['owner', 'staff'] as const

export type AnalyticsAudience = (typeof ANALYTICS_AUDIENCES)[number]

/** Sections that exist at all for an audience; granting one outside it means nothing. */
export const ANALYTICS_SECTIONS_BY_AUDIENCE: Record<AnalyticsAudience, readonly AnalyticsSection[]> =
  {
    owner: ['facilityInsights', 'portfolio', 'ratings', 'revenue', 'teamPerformance', 'teamAudit'],
    staff: ['facilityInsights', 'portfolio', 'ratings', 'revenue', 'myActivity'],
  }

export function isAnalyticsSection(value: string): value is AnalyticsSection {
  return (ANALYTICS_SECTIONS as readonly string[]).includes(value)
}

/**
 * The `analytics` key of a plan's Entitlements: an allow-list per audience, set by a platform
 * admin on the plan (and, like every entitlement key, replaceable by a negotiated override).
 * A type alias, not an interface, because it is stored inside a Prisma `Json` column.
 */
export type AnalyticsEntitlement = {
  owner: AnalyticsSection[]
  staff: AnalyticsSection[]
}

/** What a plan written before this key existed is migrated to: everything. */
export const ALL_ANALYTICS_SECTIONS: AnalyticsEntitlement = {
  owner: [...ANALYTICS_SECTIONS_BY_AUDIENCE.owner],
  staff: [...ANALYTICS_SECTIONS_BY_AUDIENCE.staff],
}

/** GET /operator-analytics/access: what the caller may see, per operator they belong to. */
export interface MyAnalyticsAccess {
  operators: Array<{
    operatorId: string
    operatorName: string
    memberRole: 'ADMIN' | 'STAFF'
    visible: AnalyticsSection[]
  }>
}

// ─── Platform admin hub: /admin/analytics/* ───

export interface AnalyticsRangeEcho {
  /** ISO-8601, inclusive. */
  from: string
  /** ISO-8601, exclusive. */
  to: string
}

export interface DailyPoint {
  /** `YYYY-MM-DD`, Europe/Athens. */
  day: string
  value: number
}

/** GET /admin/analytics/users?from&to */
export interface AdminUserStats {
  range: AnalyticsRangeEcho
  riders: {
    total: number
    /** Keyed by MobileUserStatus. */
    byStatus: Record<string, number>
    emailVerified: number
    newInRange: number
    /** New riders in the same-length range immediately before. */
    newInPreviousRange: number
  }
  activeRiders: {
    /** Distinct riders active in the last 1 / 7 / 30 days, as of now. */
    daily: number
    weekly: number
    monthly: number
  }
  signUpSeries: DailyPoint[]
  /** Daily active riders per day of the range, from the nightly snapshot. */
  activeSeries: DailyPoint[]
  portalAccounts: {
    /** Keyed by UserRole; PURGED/archived accounts excluded. */
    byRole: Record<string, number>
  }
  operators: {
    total: number
    /** Keyed by OperatorStatus. */
    byStatus: Record<string, number>
    newInRange: number
  }
}

/** GET /admin/analytics/facilities?from&to */
export interface AdminFacilityStats {
  range: AnalyticsRangeEcho
  total: number
  /** Keyed by FacilityKind. */
  byKind: Record<string, number>
  published: number
  unpublished: number
  /** BUSINESS facilities owned by a real operator vs the unclaimed-import operator. */
  claimed: number
  unclaimed: number
  reports: { open: number; createdInRange: number }
  votes: { up: number; down: number; castInRange: number }
  parkingSessions: {
    inRange: number
    /** Keyed by ParkingOutcome. */
    byOutcome: Record<string, number>
  }
}

export interface EngagementFacilityRow extends EngagementCounts {
  facilityId: string
  facilityName: string
  /** FacilityKind. */
  kind: string
  operatorName: string | null
}

/** GET /admin/analytics/engagement?from&to&kind? */
export interface AdminEngagementStats {
  range: AnalyticsRangeEcho
  totals: EngagementCounts
  previous: EngagementCounts
  series: InsightsSeriesPoint[]
  /** Keyed by FacilityKind. */
  byKind: Record<string, EngagementCounts>
  /** Top 20 by impressions. */
  topFacilities: EngagementFacilityRow[]
}

export interface SubscriptionPlanBucket {
  planId: string
  planName: string
  active: number
  trialing: number
}

export interface SubscriptionSideStats {
  /** Keyed by SubscriptionStatus. */
  byStatus: Record<string, number>
  newInRange: number
  cancelledInRange: number
  /** Trials in the range that became ACTIVE. */
  trialConversions: number
  /** ACTIVE + PAST_DUE normalised to one month (yearly ÷ 12), whole cents. */
  monthlyRecurringCents: number
  byPlan: SubscriptionPlanBucket[]
}

/** GET /admin/analytics/subscriptions?from&to */
export interface AdminSubscriptionStats {
  range: AnalyticsRangeEcho
  currency: string
  operator: SubscriptionSideStats
  driver: SubscriptionSideStats
}

export const PLATFORM_ACTIVITY_METRICS = [
  'searches',
  'searchesZeroResults',
  'autocompleteQueries',
  'routeRequests',
  'etaBatchRequests',
  'navStarts',
  'mobileSignUps',
  /** Nightly snapshots; summing them over days is meaningless, read the last value. */
  'activeRidersDaily',
  'activeRidersWeekly',
  'activeRidersMonthly',
] as const

export type PlatformActivityMetric = (typeof PLATFORM_ACTIVITY_METRICS)[number]

export type PlatformActivityCounts = Record<PlatformActivityMetric, number>

/** Search-demand cells are geohash precision 6 (~1.2 × 0.6 km) and kept 183 days. */
export const SEARCH_CELL_GEOHASH_PRECISION = 6
export const SEARCH_CELL_RETENTION_DAYS = 183

export const NAV_SDK_MONTHLY_CAP = 1000

export interface SearchDemandCell {
  geohash: string
  /** Cell centre. */
  lat: number
  lng: number
  searches: number
  zeroResults: number
}

/** GET /admin/analytics/search?from&to */
export interface AdminSearchStats {
  range: AnalyticsRangeEcho
  /** Additive metrics summed over the range; snapshot metrics carry the latest value. */
  totals: PlatformActivityCounts
  previous: PlatformActivityCounts
  series: Array<{ day: string } & PlatformActivityCounts>
  navSdk: { monthlyCap: typeof NAV_SDK_MONTHLY_CAP; usedThisMonth: number }
  /** Top 500 cells by searches. */
  heatmap: SearchDemandCell[]
}

// ─── Owners: portfolio (all facilities added together) ───

export interface PortfolioFacilityRow extends EngagementCounts {
  facilityId: string
  facilityName: string
  ratingAverage: number | null
  ratingCount: number
}

/** GET /operator-insights/portfolio?days&operatorId?  Refused without `insights.advanced`. */
export interface InsightsPortfolio {
  operatorId: string
  days: number
  generatedAt: string
  totals: EngagementCounts
  previous: EngagementCounts
  series: InsightsSeriesPoint[]
  facilities: PortfolioFacilityRow[]
}

// ─── Owners and staff: team performance, own activity, scoped audit ───

export const TEAM_ACTIVITY_KINDS = [
  'checkIns',
  'checkOuts',
  'cancellations',
  'refunds',
  'reviewReplies',
  'facilityEdits',
  'tariffEdits',
] as const

export type TeamActivityKind = (typeof TEAM_ACTIVITY_KINDS)[number]

export type TeamActivityCounts = Record<TeamActivityKind, number>

export type TeamActivitySeriesPoint = { day: string } & TeamActivityCounts

export interface TeamMemberPerformance {
  userId: string
  name: string | null
  memberRole: 'ADMIN' | 'STAFF'
  counts: TeamActivityCounts
  total: number
  /** ISO-8601 of the member's latest audited action for this operator; null if none. */
  lastActiveAt: string | null
}

/** GET /operator-analytics/team?from&to&operatorId?  Owner only. */
export interface TeamPerformance {
  operatorId: string
  range: AnalyticsRangeEcho
  totals: TeamActivityCounts
  series: TeamActivitySeriesPoint[]
  members: TeamMemberPerformance[]
}

/** GET /operator-analytics/me?from&to&operatorId?  The caller's own figures only. */
export interface MyActivity {
  operatorId: string
  range: AnalyticsRangeEcho
  counts: TeamActivityCounts
  total: number
  series: TeamActivitySeriesPoint[]
  lastActiveAt: string | null
}

/** No payload and no IP: an operator sees what happened, not the forensic record. */
export interface OperatorAuditItem {
  id: string
  action: string
  entityType: string
  entityId: string
  entityLabel: string | null
  facilityId: string | null
  actorId: string | null
  actorName: string | null
  createdAt: string
}

/**
 * GET /operator-analytics/audit?operatorId?&actorId?&action?&facilityId?&from?&to?&cursor?&limit?
 * (owner) and GET /operator-analytics/me/audit (same filters minus actorId, forced to the caller).
 */
export interface OperatorAuditList {
  items: OperatorAuditItem[]
  nextCursor: string | null
}

export const OPERATOR_AUDIT_MAX_LIMIT = 100
