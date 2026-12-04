import type { FacilityAmenity } from './amenities'

/**
 * Facility ratings and reviews: the wire shapes of `/facilities/:id/reviews*`,
 * `/operator/ratings/*` and `/admin/reviews/:id`.
 *
 * Mirrored byte for byte between the api and web `vendor/types`, and hand-copied into the
 * mobile app's `src/types/ratings.ts`.
 */

export type ReviewStarRating = 1 | 2 | 3 | 4 | 5

export const REVIEW_BODY_MAX_LENGTH = 1000

export const REVIEW_STATUSES = ['PUBLISHED', 'HIDDEN'] as const

export type ReviewStatus = (typeof REVIEW_STATUSES)[number]

export interface ReviewAmenityRating {
  amenity: FacilityAmenity
  rating: ReviewStarRating
}

/** `average` is rounded to one decimal and null exactly when `count` is 0. */
export interface FacilityRating {
  average: number | null
  count: number
}

export type RatingDistribution = Record<ReviewStarRating, number>

export interface AmenityRatingSummary {
  amenity: FacilityAmenity
  average: number
  count: number
}

export interface RatingSummary extends FacilityRating {
  /** null when locked (operator overview without `ratings.insights`). */
  distribution: RatingDistribution | null
  /** null when locked (operator overview without `ratings.insights`). */
  amenities: AmenityRatingSummary[] | null
}

export interface OwnerReply {
  body: string
  repliedAt: string
}

export interface PublicReview {
  id: string
  rating: number
  body: string | null
  amenityRatings: ReviewAmenityRating[]
  /** "Maria K."; "sPark rider" when the author is unknown or detached. */
  authorName: string
  verifiedVisit: boolean
  createdAt: string
  updatedAt: string
  ownerReply: OwnerReply | null
  mine: boolean
}

export type ReviewIneligibleReason = 'EMAIL_NOT_VERIFIED' | 'NOT_REVIEWABLE'

export interface ReviewEligibility {
  canReview: boolean
  reason: ReviewIneligibleReason | null
}

/** GET /facilities/:id/reviews. The public summary is never locked. */
export interface PublicReviewPage {
  items: PublicReview[]
  nextCursor: string | null
  summary: RatingSummary
}

/** GET /facilities/:id/reviews/mine */
export interface MyReview {
  review: PublicReview | null
  eligibility: ReviewEligibility
}

/** PUT /facilities/:id/reviews/mine */
export interface UpsertReviewRequest {
  rating: ReviewStarRating
  body?: string
  amenityRatings?: ReviewAmenityRating[]
}

export const RATING_BENCHMARK_RADIUS_METERS = 3000

export interface MonthlyRating {
  /** 'YYYY-MM', a calendar month in Europe/Athens. */
  month: string
  average: number | null
  count: number
}

export interface RatingBenchmark {
  areaAverage: number | null
  areaCount: number
  radiusMeters: number
}

export interface RatingInsights {
  /** The last 12 calendar months, oldest first, the current month last. */
  monthly: MonthlyRating[]
  benchmark: RatingBenchmark
}

/** GET /operator/ratings/overview */
export interface OperatorRatingsOverview {
  facilityId: string
  /** The plan lacks `ratings.insights`; distribution, amenities and insights are then null. */
  locked: boolean
  summary: RatingSummary
  /** The five newest published reviews. */
  recent: PublicReview[]
  insights: RatingInsights | null
}

/** GET /operator/ratings/reviews */
export interface OperatorReviewPage {
  items: PublicReview[]
  nextCursor: string | null
}

/** PUT /operator/ratings/reviews/:id/reply */
export interface OwnerReplyRequest {
  body: string
}

/** PATCH /admin/reviews/:id */
export interface AdminReviewStatusRequest {
  status: ReviewStatus
}

export interface AdminReview extends PublicReview {
  facilityId: string
  status: ReviewStatus
}

/** GET /admin/reviews?facilityId&status=PUBLISHED|HIDDEN|ALL&cursor&limit */
export interface AdminReviewPage {
  items: AdminReview[]
  nextCursor: string | null
}
