import type { InsightsOverview, OperatorAlertList } from '@spark/types'
import { apiFetch } from './api'
import {
  insightsIdSchema,
  insightsOverviewQuerySchema,
  operatorAlertsQuerySchema,
} from './insights-schema'
import type { InsightsOverviewQuery, OperatorAlertsQuery } from './insights-schema'

export function getInsightsOverview(query: InsightsOverviewQuery): Promise<InsightsOverview> {
  const parsed = insightsOverviewQuerySchema.parse(query)
  const params = new URLSearchParams({ facilityId: parsed.facilityId })
  if (parsed.days !== undefined) params.set('days', String(parsed.days))
  return apiFetch<InsightsOverview>(`/operator-insights/overview?${params}`)
}

export async function loadInsightsOverview(
  query: InsightsOverviewQuery,
): Promise<InsightsOverview | null> {
  try {
    return await getInsightsOverview(query)
  } catch {
    return null
  }
}

export function listOperatorAlerts(query: OperatorAlertsQuery = {}): Promise<OperatorAlertList> {
  const parsed = operatorAlertsQuerySchema.parse(query)
  const params = new URLSearchParams()
  if (parsed.unreadOnly !== undefined) params.set('unreadOnly', String(parsed.unreadOnly))
  if (parsed.limit !== undefined) params.set('limit', String(parsed.limit))
  const qs = params.toString()
  return apiFetch<OperatorAlertList>(`/operator-insights/alerts${qs ? `?${qs}` : ''}`)
}

export async function loadOperatorAlerts(
  query: OperatorAlertsQuery = {},
): Promise<OperatorAlertList | null> {
  try {
    return await listOperatorAlerts(query)
  } catch {
    return null
  }
}

export function markAlertRead(alertId: string): Promise<void> {
  return apiFetch<void>(`/operator-insights/alerts/${insightsIdSchema.parse(alertId)}/read`, {
    method: 'POST',
  })
}

export function markAllAlertsRead(): Promise<void> {
  return apiFetch<void>('/operator-insights/alerts/read-all', { method: 'POST' })
}
