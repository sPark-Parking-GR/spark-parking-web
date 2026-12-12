import type {
  AdminEngagementStats,
  AdminFacilityStats,
  AdminSearchStats,
  AdminSubscriptionStats,
  AdminUserStats,
} from '@spark/types'
import { apiFetch } from './api'
import { adminAnalyticsRangeSchema, engagementKindSchema } from './admin-analytics-schema'
import type { AdminAnalyticsRange, EngagementKind } from './admin-analytics-schema'

function rangeQuery(range: AdminAnalyticsRange): URLSearchParams {
  const parsed = adminAnalyticsRangeSchema.parse(range)
  return new URLSearchParams({ from: parsed.from, to: parsed.to })
}

export function getAdminUserStats(range: AdminAnalyticsRange): Promise<AdminUserStats> {
  return apiFetch<AdminUserStats>(`/admin/analytics/users?${rangeQuery(range)}`)
}

export function getAdminFacilityStats(range: AdminAnalyticsRange): Promise<AdminFacilityStats> {
  return apiFetch<AdminFacilityStats>(`/admin/analytics/facilities?${rangeQuery(range)}`)
}

export function getAdminEngagementStats(
  range: AdminAnalyticsRange,
  kind?: EngagementKind,
): Promise<AdminEngagementStats> {
  const query = rangeQuery(range)
  if (kind !== undefined) query.set('kind', engagementKindSchema.parse(kind))
  return apiFetch<AdminEngagementStats>(`/admin/analytics/engagement?${query}`)
}

export function getAdminSubscriptionStats(
  range: AdminAnalyticsRange,
): Promise<AdminSubscriptionStats> {
  return apiFetch<AdminSubscriptionStats>(`/admin/analytics/subscriptions?${rangeQuery(range)}`)
}

export function getAdminSearchStats(range: AdminAnalyticsRange): Promise<AdminSearchStats> {
  return apiFetch<AdminSearchStats>(`/admin/analytics/search?${rangeQuery(range)}`)
}
