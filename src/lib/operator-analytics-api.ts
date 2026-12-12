import { cache } from 'react'
import type {
  InsightsPortfolio,
  MyActivity,
  MyAnalyticsAccess,
  OperatorAuditList,
  TeamPerformance,
} from '@spark/types'
import { apiFetch } from './api'
import {
  myAuditQuerySchema,
  operatorAuditQuerySchema,
  operatorRangeQuerySchema,
  portfolioQuerySchema,
} from './operator-analytics-schema'
import type {
  MyAuditQuery,
  OperatorAuditQuery,
  OperatorRangeQuery,
  PortfolioQuery,
} from './operator-analytics-schema'

function search(entries: Record<string, string | number | undefined>): string {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(entries)) {
    if (value !== undefined) params.set(key, String(value))
  }
  const qs = params.toString()
  return qs ? `?${qs}` : ''
}

/** What the caller's plans let them see, once per request however many components ask. */
export const getMyAnalyticsAccess = cache((): Promise<MyAnalyticsAccess> =>
  apiFetch<MyAnalyticsAccess>('/operator-analytics/access'),
)

export function getInsightsPortfolio(query: PortfolioQuery = {}): Promise<InsightsPortfolio> {
  const parsed = portfolioQuerySchema.parse(query)
  return apiFetch<InsightsPortfolio>(`/operator-insights/portfolio${search(parsed)}`)
}

export function getTeamPerformance(query: OperatorRangeQuery): Promise<TeamPerformance> {
  const parsed = operatorRangeQuerySchema.parse(query)
  return apiFetch<TeamPerformance>(`/operator-analytics/team${search(parsed)}`)
}

export function getMyActivity(query: OperatorRangeQuery): Promise<MyActivity> {
  const parsed = operatorRangeQuerySchema.parse(query)
  return apiFetch<MyActivity>(`/operator-analytics/me${search(parsed)}`)
}

export function listOperatorAudit(query: OperatorAuditQuery = {}): Promise<OperatorAuditList> {
  const parsed = operatorAuditQuerySchema.parse(query)
  return apiFetch<OperatorAuditList>(`/operator-analytics/audit${search(parsed)}`)
}

export function listMyAudit(query: MyAuditQuery = {}): Promise<OperatorAuditList> {
  const parsed = myAuditQuerySchema.parse(query)
  return apiFetch<OperatorAuditList>(`/operator-analytics/me/audit${search(parsed)}`)
}

/** The path the export route relays; the same filters as the feed, without paging. */
export function operatorAuditExportPath(
  query: Omit<OperatorAuditQuery, 'cursor' | 'limit'> = {},
): string {
  const filters = operatorAuditQuerySchema.omit({ cursor: true, limit: true }).parse(query)
  return `/operator-analytics/audit/export${search(filters)}`
}
