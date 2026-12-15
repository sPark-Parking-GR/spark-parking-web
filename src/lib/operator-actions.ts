'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { apiFetch, ApiError, AuthRequiredError } from './api'
import type { InviteSummary } from './invite-actions'
import type { LifecycleItemStatus } from './lifecycle-constants'
import { OPERATOR_ID_PATTERN } from './operator-id'

const ONBOARDING_PATH = '/admin/onboarding'

export type OperatorStatus = 'PENDING' | 'VERIFIED' | 'SUSPENDED'
export type OperatorLifecycleStatus = 'ACTIVE' | LifecycleItemStatus

export type OperatorSubscriptionStatus = 'TRIALING' | 'ACTIVE' | 'PAST_DUE' | 'CANCELLED'

export interface OperatorSubscriptionSummary {
  planCode: string
  planName: string
  status: OperatorSubscriptionStatus
  trialEndsAt: string | null
  currentPeriodEnd: string | null
  cancelAtPeriodEnd: boolean
}

export interface OperatorSummary {
  id: string
  name: string
  legalName: string | null
  taxId: string | null
  status: OperatorStatus
  lifecycleStatus: OperatorLifecycleStatus
  facilityCount: number
  memberCount: number
  /** Paid bookings in the last 30 days. */
  recentBookings: number
  /** Null without platform:billing.manage, or when the operator holds no live subscription. */
  subscription: OperatorSubscriptionSummary | null
  verifiedAt: string | null
  createdAt: string
}

export type OperatorErrorKey =
  | 'errors.invalidOperator'
  | 'errors.suspendForbidden'
  | 'errors.reactivateForbidden'
  | 'errors.verifyForbidden'
  | 'errors.taxIdAlreadyVerified'
  | 'errors.operatorNotFound'
  | 'errors.genericError'

export type OperatorActionResult =
  { ok: true } | { ok: false; errorKey: OperatorErrorKey; detail?: string }

export interface OperatorFacilitySummary {
  id: string
  name: string
  address: string
  isActive: boolean
  isPublished: boolean
  kind: string
}

export interface OperatorPlanSummary {
  id: string
  name: string
  isActive: boolean
  isDefault: boolean
}

export interface OperatorMemberSummary {
  userId: string
  email: string
  role: string
  createdAt: string
}

export interface OperatorProfile {
  phone: string | null
  website: string | null
  billingAddress: string | null
  onboardingCompletedAt: string | null
  lifecycleChangedAt: string | null
  lifecycleReason: string | null
  purgeAfter: string | null
}

export interface OperatorRevenue {
  currency: string
  grossCents: number
  refundedCents: number
}

export interface OperatorActivity {
  since: string
  bookings: number
  /** Null without platform:billing.manage. */
  revenue: OperatorRevenue[] | null
}

export interface OperatorRatings {
  average: number | null
  count: number
  hiddenCount: number
}

export interface OperatorAlertSummary {
  id: string
  kind: string
  severity: string
  facilityId: string | null
  createdAt: string
  readAt: string | null
}

export interface OperatorDetail extends OperatorSummary {
  profile: OperatorProfile
  activity: OperatorActivity
  ratings: OperatorRatings
  openAlerts: OperatorAlertSummary[]
  /** Null without platform:role.grant. */
  invites: InviteSummary[] | null
  facilities: OperatorFacilitySummary[]
  plans: OperatorPlanSummary[]
  members: OperatorMemberSummary[]
}

export async function listOperatorsAction(): Promise<OperatorSummary[]> {
  try {
    return await apiFetch<OperatorSummary[]>('/admin/operators')
  } catch (err) {
    if (err instanceof AuthRequiredError) redirect('/login')
    return []
  }
}

async function transitionOperator(
  id: string,
  path: 'suspend' | 'reactivate' | 'verify',
  errors: { forbiddenKey: OperatorErrorKey },
): Promise<OperatorActionResult> {
  // A server action takes any FormData, so the id is checked before it becomes an API path.
  if (!OPERATOR_ID_PATTERN.test(id)) return { ok: false, errorKey: 'errors.invalidOperator' }

  try {
    await apiFetch(`/admin/operators/${id}/${path}`, { method: 'POST' })
  } catch (err) {
    if (err instanceof AuthRequiredError) redirect('/login')
    if (err instanceof ApiError) {
      if (err.status === 403) return { ok: false, errorKey: errors.forbiddenKey }
      if (err.status === 404) return { ok: false, errorKey: 'errors.operatorNotFound' }
      if (err.status === 409 && err.code === 'TAX_ID_ALREADY_VERIFIED')
        return { ok: false, errorKey: 'errors.taxIdAlreadyVerified' }
      if (err.status === 409)
        return { ok: false, errorKey: 'errors.genericError', detail: err.message }
    }
    return { ok: false, errorKey: 'errors.genericError' }
  }

  revalidatePath(ONBOARDING_PATH)
  revalidatePath(`/admin/operators/${id}`)
  revalidatePath('/admin/operators')
  return { ok: true }
}

export async function suspendOperatorAction(
  _prev: OperatorActionResult,
  formData: FormData,
): Promise<OperatorActionResult> {
  const id = String(formData.get('id') ?? '')
  return transitionOperator(id, 'suspend', {
    forbiddenKey: 'errors.suspendForbidden',
  })
}

export async function reactivateOperatorAction(
  _prev: OperatorActionResult,
  formData: FormData,
): Promise<OperatorActionResult> {
  const id = String(formData.get('id') ?? '')
  return transitionOperator(id, 'reactivate', {
    forbiddenKey: 'errors.reactivateForbidden',
  })
}

export async function verifyOperatorAction(
  _prev: OperatorActionResult,
  formData: FormData,
): Promise<OperatorActionResult> {
  const id = String(formData.get('id') ?? '')
  return transitionOperator(id, 'verify', {
    forbiddenKey: 'errors.verifyForbidden',
  })
}
