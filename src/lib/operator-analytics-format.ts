import type { AuditAction, TeamActivityKind, TeamActivitySeriesPoint } from '@spark/types'

/** Seven kinds are too many lines for one chart, so the series is drawn as three families. */
export const ACTIVITY_GROUPS = [
  { key: 'desk', kinds: ['checkIns', 'checkOuts'] },
  { key: 'exceptions', kinds: ['cancellations', 'refunds'] },
  { key: 'management', kinds: ['reviewReplies', 'facilityEdits', 'tariffEdits'] },
] as const satisfies ReadonlyArray<{ key: string; kinds: readonly TeamActivityKind[] }>

export type ActivityGroupKey = (typeof ACTIVITY_GROUPS)[number]['key']

export type GroupedActivityPoint = { day: string } & Record<ActivityGroupKey, number>

export function groupActivitySeries(
  series: readonly TeamActivitySeriesPoint[],
): GroupedActivityPoint[] {
  return series.map((point) => {
    const grouped = { day: point.day } as GroupedActivityPoint
    for (const group of ACTIVITY_GROUPS) {
      grouped[group.key] = group.kinds.reduce((sum, kind) => sum + point[kind], 0)
    }
    return grouped
  })
}

/** The actions an operator's feed is worth narrowing to; every one has a label in the audit table. */
export const OPERATOR_AUDIT_FILTER_ACTIONS = [
  'booking.checked_in',
  'booking.checked_out',
  'booking.cancelled',
  'booking.refunded',
  'review.replied',
  'review.reply_deleted',
  'facility.created',
  'facility.updated',
  'facility.archived',
  'facility.tariff_assigned',
  'facility.tariff_unassigned',
  'tariff_plan.created',
  'tariff_plan.updated',
  'tariff_plan.archived',
  'operator_member.removed',
  'operator_member.role_changed',
  'invite.created',
  'invite.revoked',
] as const satisfies readonly AuditAction[]
