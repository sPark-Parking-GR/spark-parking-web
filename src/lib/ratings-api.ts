import type {
  AdminReview,
  AdminReviewPage,
  AdminReviewStatusRequest,
  OperatorRatingsOverview,
  OperatorReviewPage,
  PublicReview,
} from '@spark/types'
import { apiFetch } from './api'
import {
  operatorReviewQuerySchema,
  ownerReplyBodySchema,
  adminReviewQuerySchema,
  ratingsIdSchema,
  reviewStatusChangeSchema,
} from './ratings-schema'
import type { AdminReviewQuery, OperatorReviewQuery } from './ratings-schema'

export function getOperatorRatingsOverview(facilityId: string): Promise<OperatorRatingsOverview> {
  const params = new URLSearchParams({ facilityId: ratingsIdSchema.parse(facilityId) })
  return apiFetch<OperatorRatingsOverview>(`/operator/ratings/overview?${params}`)
}

export async function loadOperatorRatingsOverview(
  facilityId: string,
): Promise<OperatorRatingsOverview | null> {
  try {
    return await getOperatorRatingsOverview(facilityId)
  } catch {
    return null
  }
}

export function listOperatorReviews(query: OperatorReviewQuery): Promise<OperatorReviewPage> {
  const parsed = operatorReviewQuerySchema.parse(query)
  const params = new URLSearchParams({ facilityId: parsed.facilityId })
  if (parsed.cursor) params.set('cursor', parsed.cursor)
  if (parsed.rating !== undefined) params.set('rating', String(parsed.rating))
  if (parsed.withComment !== undefined) params.set('withComment', String(parsed.withComment))
  return apiFetch<OperatorReviewPage>(`/operator/ratings/reviews?${params}`)
}

export function putOwnerReply(reviewId: string, body: string): Promise<PublicReview> {
  return apiFetch<PublicReview>(
    `/operator/ratings/reviews/${ratingsIdSchema.parse(reviewId)}/reply`,
    { method: 'PUT', body: JSON.stringify({ body: ownerReplyBodySchema.parse(body) }) },
  )
}

export function deleteOwnerReply(reviewId: string): Promise<void> {
  return apiFetch<void>(`/operator/ratings/reviews/${ratingsIdSchema.parse(reviewId)}/reply`, {
    method: 'DELETE',
  })
}

/**
 * Reviews for the platform, hidden ones included so they stay restorable: one facility's, one
 * operator's, or the whole moderation queue when neither is given.
 */
export function listAdminReviews(query: AdminReviewQuery): Promise<AdminReviewPage> {
  const parsed = adminReviewQuerySchema.parse(query)
  const params = new URLSearchParams({ status: parsed.status })
  if (parsed.facilityId) params.set('facilityId', parsed.facilityId)
  if (parsed.operatorId) params.set('operatorId', parsed.operatorId)
  if (parsed.cursor) params.set('cursor', parsed.cursor)
  if (parsed.limit !== undefined) params.set('limit', String(parsed.limit))
  return apiFetch<AdminReviewPage>(`/admin/reviews?${params}`)
}

export function setReviewStatus(
  reviewId: string,
  change: AdminReviewStatusRequest,
): Promise<AdminReview> {
  return apiFetch<AdminReview>(`/admin/reviews/${ratingsIdSchema.parse(reviewId)}`, {
    method: 'PATCH',
    body: JSON.stringify(reviewStatusChangeSchema.parse(change)),
  })
}
