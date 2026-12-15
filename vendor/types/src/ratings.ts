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

export const REVIEW_MODERATION_REASON_MAX_LENGTH = 500

/** A review without a verified visit needs an account at least this old. */
export const REVIEW_MIN_ACCOUNT_AGE_DAYS = 7

/** Reviews one rider may create in a rolling 24 hours; edits do not count. */
export const REVIEW_DAILY_LIMIT = 5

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
  /** The rider edited the review after this reply was written. */
  stale: boolean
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

/**
 * ACCOUNT_TOO_NEW: no verified visit and the account is younger than
 * REVIEW_MIN_ACCOUNT_AGE_DAYS. DAILY_LIMIT: REVIEW_DAILY_LIMIT new reviews in the last
 * 24 hours. Both apply only to writing a new review; an existing one stays editable.
 */
export type ReviewIneligibleReason =
  'EMAIL_NOT_VERIFIED' | 'NOT_REVIEWABLE' | 'ACCOUNT_TOO_NEW' | 'DAILY_LIMIT'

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

/**
 * GET /facilities/:id/reviews/mine. The author sees their review even when a moderator hid
 * it; status and moderationReason say so. Editing a hidden review keeps it hidden.
 */
export interface MyReview {
  review: PublicReview | null
  /** null exactly when review is null. */
  status: ReviewStatus | null
  /** The moderator's reason, set only while status is HIDDEN. */
  moderationReason: string | null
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
  /** Required when status is HIDDEN, 3..REVIEW_MODERATION_REASON_MAX_LENGTH chars; shown to the author. */
  reason?: string
}

export interface AdminReview extends PublicReview {
  facilityId: string
  facilityName: string
  status: ReviewStatus
  moderationReason: string | null
  /**
   * The author's account is suspended: the review is out of every public list and every
   * aggregate until the account is reactivated, whatever its status.
   */
  authorSuspended: boolean
}

/** GET /admin/reviews?facilityId&operatorId&status=PUBLISHED|HIDDEN|ALL&cursor&limit */
export interface AdminReviewPage {
  items: AdminReview[]
  nextCursor: string | null
}
