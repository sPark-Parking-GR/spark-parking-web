import { z } from 'zod'
import {
  REVIEW_BODY_MAX_LENGTH,
  REVIEW_MODERATION_REASON_MAX_LENGTH,
  REVIEW_STATUSES,
} from '@spark/types'
import type { AdminReviewStatusRequest } from '@spark/types'

export const ratingsIdSchema = z.string().trim().min(1).max(64)

export const ownerReplyBodySchema = z.string().trim().min(1).max(REVIEW_BODY_MAX_LENGTH)

export const REVIEW_MODERATION_REASON_MIN_LENGTH = 3

export const moderationReasonSchema = z
  .string()
  .trim()
  .min(REVIEW_MODERATION_REASON_MIN_LENGTH)
  .max(REVIEW_MODERATION_REASON_MAX_LENGTH)

/** Hiding needs the reason the author will read; restoring carries none. */
export const reviewStatusChangeSchema = z.discriminatedUnion('status', [
  z.object({ status: z.literal('HIDDEN'), reason: moderationReasonSchema }),
  z.object({ status: z.literal('PUBLISHED') }),
]) satisfies z.ZodType<AdminReviewStatusRequest, z.ZodTypeDef, unknown>

const starSchema = z.coerce.number().int().min(1).max(5)

const cursorSchema = z.string().trim().min(1).max(200)

export const operatorReviewQuerySchema = z.object({
  facilityId: ratingsIdSchema,
  cursor: cursorSchema.optional(),
  rating: starSchema.optional(),
  withComment: z.boolean().optional(),
})

export type OperatorReviewQuery = z.infer<typeof operatorReviewQuerySchema>

export const adminReviewQuerySchema = z.object({
  facilityId: ratingsIdSchema.optional(),
  operatorId: ratingsIdSchema.optional(),
  status: z.enum([...REVIEW_STATUSES, 'ALL']).default('ALL'),
  cursor: cursorSchema.optional(),
  limit: z.number().int().min(1).max(50).optional(),
})

export type AdminReviewQuery = z.input<typeof adminReviewQuerySchema>

export interface ReviewListFilters {
  rating?: number
  withComment?: boolean
  cursor?: string
}

/** Reads the list filters off a page's search params; anything malformed is simply dropped. */
export function parseReviewFilters(params: {
  rating?: string
  comment?: string
  cursor?: string
}): ReviewListFilters {
  const rating = starSchema.safeParse(params.rating)
  const cursor = cursorSchema.safeParse(params.cursor)
  return {
    ...(rating.success ? { rating: rating.data } : {}),
    ...(params.comment === '1' ? { withComment: true } : {}),
    ...(cursor.success ? { cursor: cursor.data } : {}),
  }
}
