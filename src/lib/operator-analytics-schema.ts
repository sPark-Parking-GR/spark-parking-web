import { z } from 'zod'
import { OPERATOR_AUDIT_MAX_LIMIT } from '@spark/types'
import { insightsDaysSchema, insightsIdSchema } from './insights-schema'

const isoSchema = z.string().datetime()

export const portfolioQuerySchema = z.object({
  days: insightsDaysSchema.optional(),
  operatorId: insightsIdSchema.optional(),
})

export type PortfolioQuery = z.infer<typeof portfolioQuerySchema>

export const operatorRangeQuerySchema = z.object({
  from: isoSchema,
  to: isoSchema,
  operatorId: insightsIdSchema.optional(),
})

export type OperatorRangeQuery = z.infer<typeof operatorRangeQuerySchema>

export const operatorAuditQuerySchema = z.object({
  operatorId: insightsIdSchema.optional(),
  actorId: insightsIdSchema.optional(),
  action: z.string().trim().min(1).max(200).optional(),
  facilityId: insightsIdSchema.optional(),
  from: isoSchema.optional(),
  to: isoSchema.optional(),
  cursor: z.string().min(1).max(500).optional(),
  limit: z.number().int().min(1).max(OPERATOR_AUDIT_MAX_LIMIT).optional(),
})

export type OperatorAuditQuery = z.infer<typeof operatorAuditQuerySchema>

export const myAuditQuerySchema = operatorAuditQuerySchema.omit({ actorId: true })

export type MyAuditQuery = z.infer<typeof myAuditQuerySchema>

export const OPERATOR_EXPORT_FILENAME = /^[A-Za-z0-9][A-Za-z0-9._-]{0,99}\.csv$/

const dayParam = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((value) => !Number.isNaN(Date.parse(`${value}T00:00:00Z`)))

/** The audit filters as they sit in a page's query string; a part that does not parse is dropped. */
export interface AuditFilterParams {
  actorId?: string
  action?: string
  facilityId?: string
  /** `YYYY-MM-DD`, inclusive. */
  fromDay?: string
  /** `YYYY-MM-DD`, inclusive. */
  toDay?: string
}

function part<T>(schema: z.ZodType<T>, value: string | undefined): T | undefined {
  const parsed = schema.safeParse(value)
  return parsed.success ? parsed.data : undefined
}

export function parseAuditFilterParams(raw: {
  actorId?: string
  action?: string
  facilityId?: string
  from?: string
  to?: string
}): AuditFilterParams {
  const id = insightsIdSchema
  return {
    actorId: part(id, raw.actorId),
    action: part(z.string().trim().min(1).max(200), raw.action),
    facilityId: part(id, raw.facilityId),
    fromDay: part(dayParam, raw.from),
    toDay: part(dayParam, raw.to),
  }
}

/** Day filters as the API's ISO range: `to` is exclusive, so it is the midnight after the last day. */
export function auditRangeIso(
  fromDay: string | undefined,
  toDay: string | undefined,
): { from?: string; to?: string } {
  const next = toDay ? new Date(Date.parse(`${toDay}T00:00:00Z`) + 24 * 60 * 60 * 1000) : undefined
  return {
    from: fromDay ? new Date(`${fromDay}T00:00:00Z`).toISOString() : undefined,
    to: next?.toISOString(),
  }
}

export const TEAM_ACTIVITY_TABS = ['performance', 'log'] as const

export type TeamActivityTab = (typeof TEAM_ACTIVITY_TABS)[number]

export function parseTeamActivityTab(
  value: string | undefined,
  allowed: readonly TeamActivityTab[],
): TeamActivityTab | null {
  const wanted = (TEAM_ACTIVITY_TABS as readonly string[]).includes(value ?? '')
    ? (value as TeamActivityTab)
    : undefined
  return wanted && allowed.includes(wanted) ? wanted : (allowed[0] ?? null)
}

/** The filters as the export route reads them: the page's own parameters, days as days. */
export function auditExportSearch(operatorId: string, filters: AuditFilterParams): string {
  const params = new URLSearchParams({ operatorId })
  if (filters.actorId) params.set('actorId', filters.actorId)
  if (filters.action) params.set('action', filters.action)
  if (filters.facilityId) params.set('facilityId', filters.facilityId)
  if (filters.fromDay) params.set('from', filters.fromDay)
  if (filters.toDay) params.set('to', filters.toDay)
  return params.toString()
}
