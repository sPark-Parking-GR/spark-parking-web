import type {
  AdminReview,
  OperatorRatingsOverview,
  OperatorReviewPage,
  PublicReview,
  PublicReviewPage,
  ReviewStatus,
} from '@spark/types'
import { apiFetch } from './api'
import {
  operatorReviewQuerySchema,
  ownerReplyBodySchema,
  publicReviewQuerySchema,
  ratingsIdSchema,
  reviewStatusSchema,
} from './ratings-schema'
import type { OperatorReviewQuery, PublicReviewQuery } from './ratings-schema'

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

/** Published reviews only: the API has no admin listing, so a hidden review is not returned. */
export function listPublicReviews(query: PublicReviewQuery): Promise<PublicReviewPage> {
  const parsed = publicReviewQuerySchema.parse(query)
  const params = new URLSearchParams()
  if (parsed.cursor) params.set('cursor', parsed.cursor)
  const qs = params.toString()
  return apiFetch<PublicReviewPage>(`/facilities/${parsed.facilityId}/reviews${qs ? `?${qs}` : ''}`)
}

export function setReviewStatus(reviewId: string, status: ReviewStatus): Promise<AdminReview> {
  return apiFetch<AdminReview>(`/admin/reviews/${ratingsIdSchema.parse(reviewId)}`, {
    method: 'PATCH',
    body: JSON.stringify({ status: reviewStatusSchema.parse(status) }),
  })
}
