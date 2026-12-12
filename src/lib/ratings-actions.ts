'use server'

import { redirect } from 'next/navigation'
import { hasPlatformPermission } from '@spark/types'
import { ApiError, AuthRequiredError } from './api'
import { isFeatureRequiredError, isTrialExpiredError } from './plan-limit'
import { deleteOwnerReply, putOwnerReply, setReviewStatus } from './ratings-api'
import { ownerReplyBodySchema, ratingsIdSchema, reviewStatusChangeSchema } from './ratings-schema'
import { getActiveSession } from './session'

export type RatingsErrorKey =
  | 'errors.forbidden'
  | 'errors.notFound'
  | 'errors.rateLimited'
  | 'errors.invalidData'
  | 'errors.invalidReason'
  | 'errors.featureRequired'
  | 'errors.trialExpired'
  | 'errors.genericError'

export type RatingsActionResult = { ok: true } | { ok: false; errorKey: RatingsErrorKey }

function failure(errorKey: RatingsErrorKey): RatingsActionResult {
  return { ok: false, errorKey }
}

function mapError(err: unknown): RatingsActionResult {
  if (err instanceof AuthRequiredError) redirect('/login')
  if (isFeatureRequiredError(err)) return failure('errors.featureRequired')
  if (isTrialExpiredError(err)) return failure('errors.trialExpired')
  if (err instanceof ApiError) {
    if (err.status === 400) return failure('errors.invalidData')
    if (err.status === 403) return failure('errors.forbidden')
    if (err.status === 404) return failure('errors.notFound')
    if (err.status === 429) return failure('errors.rateLimited')
  }
  return failure('errors.genericError')
}

// A reply speaks as the business, so only its administrators may write one; the API enforces
// the same, this refuses earlier and without a round trip.
async function isOperatorAdmin(): Promise<boolean> {
  const session = await getActiveSession()
  return session.user?.role === 'operator_admin'
}

export async function replyToReviewAction(
  reviewId: string,
  body: string,
): Promise<RatingsActionResult> {
  if (!(await isOperatorAdmin())) return failure('errors.forbidden')
  const id = ratingsIdSchema.safeParse(reviewId)
  const text = ownerReplyBodySchema.safeParse(body)
  if (!id.success || !text.success) return failure('errors.invalidData')

  try {
    await putOwnerReply(id.data, text.data)
  } catch (err) {
    return mapError(err)
  }
  return { ok: true }
}

export async function deleteReplyAction(reviewId: string): Promise<RatingsActionResult> {
  if (!(await isOperatorAdmin())) return failure('errors.forbidden')
  const id = ratingsIdSchema.safeParse(reviewId)
  if (!id.success) return failure('errors.invalidData')

  try {
    await deleteOwnerReply(id.data)
  } catch (err) {
    return mapError(err)
  }
  return { ok: true }
}

export async function setReviewStatusAction(
  reviewId: string,
  status: string,
  reason?: string,
): Promise<RatingsActionResult> {
  const session = await getActiveSession()
  if (!session.user || !hasPlatformPermission(session.user.role, 'platform:tenant.write')) {
    return failure('errors.forbidden')
  }
  const id = ratingsIdSchema.safeParse(reviewId)
  if (!id.success) return failure('errors.invalidData')
  const next = reviewStatusChangeSchema.safeParse({ status, reason })
  if (!next.success) {
    return failure(status === 'HIDDEN' ? 'errors.invalidReason' : 'errors.invalidData')
  }

  try {
    await setReviewStatus(id.data, next.data)
  } catch (err) {
    if (next.data.status === 'HIDDEN' && err instanceof ApiError && err.status === 400) {
      return failure('errors.invalidReason')
    }
    return mapError(err)
  }
  return { ok: true }
}
