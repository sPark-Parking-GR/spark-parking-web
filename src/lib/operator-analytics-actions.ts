'use server'

import { redirect } from 'next/navigation'
import { z } from 'zod'
import type { OperatorAuditList } from '@spark/types'
import { ApiError, AuthRequiredError } from './api'
import { insightsIdSchema } from './insights-schema'
import { pickOperatorAccess } from './operator-analytics-access'
import { getMyAnalyticsAccess, listMyAudit, listOperatorAudit } from './operator-analytics-api'
import { auditRangeIso, parseAuditFilterParams } from './operator-analytics-schema'
import { getActiveSession } from './session'

export type LoadMoreAuditResult =
  { ok: true; page: OperatorAuditList } | { ok: false; reason: 'forbidden' | 'invalid' | 'failed' }

const loadMoreSchema = z.object({
  scope: z.enum(['team', 'me']),
  operatorId: insightsIdSchema.optional(),
  cursor: z.string().min(1).max(500),
  filters: z
    .object({
      actorId: z.string().optional(),
      action: z.string().optional(),
      facilityId: z.string().optional(),
      from: z.string().optional(),
      to: z.string().optional(),
    })
    .default({}),
})

export type LoadMoreAuditInput = z.input<typeof loadMoreSchema>

/**
 * The next page of an audit feed. The team feed is the owner's; a staff session is refused
 * here, before any request, so a hand-made call cannot widen what the page shows. The API
 * enforces the same, this only refuses earlier.
 */
export async function loadMoreAuditAction(input: LoadMoreAuditInput): Promise<LoadMoreAuditResult> {
  const parsed = loadMoreSchema.safeParse(input)
  if (!parsed.success) return { ok: false, reason: 'invalid' }
  const { scope, operatorId, cursor } = parsed.data

  const session = await getActiveSession()
  if (!session.user) return { ok: false, reason: 'forbidden' }
  if (scope === 'team' && session.user.role !== 'operator_admin') {
    return { ok: false, reason: 'forbidden' }
  }
  if (session.user.role !== 'operator_admin' && session.user.role !== 'operator_staff') {
    return { ok: false, reason: 'forbidden' }
  }

  const filters = parseAuditFilterParams(parsed.data.filters)
  const range = auditRangeIso(filters.fromDay, filters.toDay)

  try {
    const access = pickOperatorAccess(await getMyAnalyticsAccess(), operatorId)
    if (!access) return { ok: false, reason: 'forbidden' }
    const shared = {
      operatorId: access.operatorId,
      action: filters.action,
      facilityId: filters.facilityId,
      ...range,
      cursor,
    }
    if (scope === 'team') {
      if (access.memberRole !== 'ADMIN' || !access.visible.includes('teamAudit')) {
        return { ok: false, reason: 'forbidden' }
      }
      return { ok: true, page: await listOperatorAudit({ ...shared, actorId: filters.actorId }) }
    }
    if (!access.visible.includes('myActivity')) return { ok: false, reason: 'forbidden' }
    return { ok: true, page: await listMyAudit(shared) }
  } catch (err) {
    if (err instanceof AuthRequiredError) redirect('/login')
    if (err instanceof ApiError && err.status === 403) return { ok: false, reason: 'forbidden' }
    return { ok: false, reason: 'failed' }
  }
}
