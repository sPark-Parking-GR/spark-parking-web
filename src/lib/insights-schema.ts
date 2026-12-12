import { z } from 'zod'
import { INSIGHTS_DEFAULT_DAYS, INSIGHTS_RANGE_DAYS, OPERATOR_ALERTS_MAX_LIMIT } from '@spark/types'
import type { InsightsRangeDays } from '@spark/types'

export const insightsIdSchema = z.string().trim().min(1).max(64)

export const insightsDaysSchema = z.coerce
  .number()
  .int()
  .refine((value): value is InsightsRangeDays =>
    (INSIGHTS_RANGE_DAYS as readonly number[]).includes(value),
  )

export const insightsOverviewQuerySchema = z.object({
  facilityId: insightsIdSchema,
  days: insightsDaysSchema.optional(),
})

export type InsightsOverviewQuery = z.infer<typeof insightsOverviewQuerySchema>

export const operatorAlertsQuerySchema = z.object({
  unreadOnly: z.boolean().optional(),
  limit: z.number().int().min(1).max(OPERATOR_ALERTS_MAX_LIMIT).optional(),
})

export type OperatorAlertsQuery = z.infer<typeof operatorAlertsQuerySchema>

/** Reads `?days=` off a page; anything that is not 7, 30 or 90 falls back to the API default. */
export function parseInsightsDays(raw: string | undefined): InsightsRangeDays {
  const parsed = insightsDaysSchema.safeParse(raw)
  return parsed.success ? parsed.data : INSIGHTS_DEFAULT_DAYS
}
