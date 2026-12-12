'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { apiFetch, ApiError, AuthRequiredError } from './api'
import { legalAcceptanceFields, toLegalAcceptance } from './legal-schema'
import { savePendingMfa, TWO_STEP_SETUP_PATH } from './mfa-pending'
import { mfaChallengeAnswer } from './mfa-schema'
import { establishSessions } from './session'
import type { AuthResult } from '@spark/types'
import { PASSWORD_MAX, PASSWORD_MIN } from '@spark/types'
import type {
  AdminInviteIssued,
  AdminInviteSummary,
  AdminInviteTokenValidation,
} from './admin-invite-types'
import { emailField } from '@/lib/email-schema'
import { forwardingFetch } from './forwarding-fetch'

const BASE_URL = process.env['NEXT_PUBLIC_API_URL'] ?? 'http://127.0.0.1:3001/api/v1'

const ADMINS_PATH = '/admin/admins'

export type AdminInviteMutationErrorKey =
  | 'errors.invalidInvite'
  | 'errors.forbidden'
  | 'errors.inviteNotFound'
  | 'errors.emailTaken'
  | 'errors.invalidData'
  | 'errors.genericError'
  | string

export type SendAdminInviteResult =
  | { ok: true; delivered: boolean }
  | { ok: false; errorKey: AdminInviteMutationErrorKey; detail?: string }

export type ResendAdminInviteResult =
  | { ok: true; delivered: boolean }
  | { ok: false; errorKey: AdminInviteMutationErrorKey; detail?: string }

export type RevokeAdminInviteResult =
  { ok: true } | { ok: false; errorKey: AdminInviteMutationErrorKey; detail?: string }

export type ValidateAdminInviteResult =
  { ok: true; data: AdminInviteTokenValidation } | { ok: false; status: number }

export type AcceptAdminInviteResult =
  | { ok: true; redirectTo: string }
  | { ok: false; errorKey: string; detail?: string; loginHint?: boolean }

const sendAdminInviteSchema = z.object({
  email: emailField('validation.emailInvalid'),
  displayName: z
    .string()
    .trim()
    // 120, matching createAdminInviteSchema. At 200 the browser accepted a name the API
    // then rejected, so the only feedback was a generic failure after submit.
    .max(120, 'validation.displayNameTooLong')
    .optional()
    .transform((value) => (value ? value : undefined)),
})

const setPasswordSchema = z.object({
  password: z.string().min(PASSWORD_MIN, 'passwordTooShort').max(PASSWORD_MAX, 'passwordTooLong'),
  legal: legalAcceptanceFields,
})

export async function sendAdminInviteAction(
  _prev: SendAdminInviteResult,
  formData: FormData,
): Promise<SendAdminInviteResult> {
  const parsed = sendAdminInviteSchema.safeParse({
    email: formData.get('email'),
    displayName: formData.get('displayName'),
  })
  if (!parsed.success) {
    return { ok: false, errorKey: parsed.error.issues[0]?.message ?? 'errors.invalidData' }
  }

  let issued: AdminInviteIssued
  try {
    issued = await apiFetch<AdminInviteIssued>('/admin-invites', {
      method: 'POST',
      body: JSON.stringify(parsed.data),
    })
  } catch (err) {
    if (err instanceof AuthRequiredError) redirect('/login')
    if (err instanceof ApiError) {
      if (err.status === 403) return { ok: false, errorKey: 'errors.forbidden' }
      if (err.status === 409) return { ok: false, errorKey: 'errors.emailTaken' }
      if (err.status === 400) {
        const detail = err.errors
          ?.map((issue) => (issue.path ? `${issue.path}: ${issue.message}` : issue.message))
          .join('; ')
        return {
          ok: false,
          errorKey: 'errors.invalidData',
          detail: detail || err.message || undefined,
        }
      }
    }
    return { ok: false, errorKey: 'errors.genericError' }
  }

  revalidatePath(ADMINS_PATH)
  return { ok: true, delivered: issued.delivered }
}

export async function listAdminInvitesAction(): Promise<AdminInviteSummary[]> {
  try {
    return await apiFetch<AdminInviteSummary[]>('/admin-invites')
  } catch (err) {
    if (err instanceof AuthRequiredError) redirect('/login')
    return []
  }
}

export async function resendAdminInviteAction(
  _prev: ResendAdminInviteResult,
  formData: FormData,
): Promise<ResendAdminInviteResult> {
  const id = String(formData.get('id'))
  if (!id) return { ok: false, errorKey: 'errors.invalidInvite' }

  let issued: AdminInviteIssued
  try {
    issued = await apiFetch<AdminInviteIssued>(`/admin-invites/${id}/resend`, {
      method: 'POST',
    })
  } catch (err) {
    if (err instanceof AuthRequiredError) redirect('/login')
    if (err instanceof ApiError) {
      if (err.status === 403) return { ok: false, errorKey: 'errors.forbidden' }
      if (err.status === 404) return { ok: false, errorKey: 'errors.inviteNotFound' }
      if (err.status === 409)
        return { ok: false, errorKey: 'errors.genericError', detail: err.message }
    }
    return { ok: false, errorKey: 'errors.genericError' }
  }

  revalidatePath(ADMINS_PATH)
  return { ok: true, delivered: issued.delivered }
}

export async function revokeAdminInviteAction(
  _prev: RevokeAdminInviteResult,
  formData: FormData,
): Promise<RevokeAdminInviteResult> {
  const id = String(formData.get('id'))
  if (!id) return { ok: false, errorKey: 'errors.invalidInvite' }

  try {
    await apiFetch(`/admin-invites/${id}/revoke`, { method: 'POST' })
  } catch (err) {
    if (err instanceof AuthRequiredError) redirect('/login')
    if (err instanceof ApiError) {
      if (err.status === 403) return { ok: false, errorKey: 'errors.forbidden' }
      if (err.status === 404) return { ok: false, errorKey: 'errors.inviteNotFound' }
      if (err.status === 409)
        return { ok: false, errorKey: 'errors.genericError', detail: err.message }
    }
    return { ok: false, errorKey: 'errors.genericError' }
  }

  revalidatePath(ADMINS_PATH)
  return { ok: true }
}

export async function validateAdminInviteAction(token: string): Promise<ValidateAdminInviteResult> {
  try {
    const response = await forwardingFetch(
      `${BASE_URL}/admin-invites/token/${encodeURIComponent(token)}`,
      { cache: 'no-store' },
    )
    if (!response.ok) {
      return { ok: false, status: response.status }
    }
    const data = (await response.json()) as AdminInviteTokenValidation
    return { ok: true, data }
  } catch {
    return { ok: false, status: 0 }
  }
}

export async function acceptAdminInviteAction(
  token: string,
  input: { password: string; legal: Record<string, unknown> },
): Promise<AcceptAdminInviteResult> {
  const parsed = setPasswordSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, errorKey: parsed.error.issues[0]?.message ?? 'genericError' }
  }

  let response: Response
  try {
    response = await forwardingFetch(
      `${BASE_URL}/admin-invites/token/${encodeURIComponent(token)}/accept`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          password: parsed.data.password,
          legalAcceptance: toLegalAcceptance(parsed.data.legal),
        }),
        cache: 'no-store',
      },
    )
  } catch {
    return { ok: false, errorKey: 'unreachable' }
  }

  if (!response.ok) {
    if (response.status === 409) {
      // Two different conflicts share this status, and they are opposites: a link that was
      // genuinely redeemed already, versus an address that already has an account. Reporting
      // the second as the first is how a live invite looks like a reused one.
      const body = (await response.json().catch(() => ({}))) as { code?: string }
      if (body.code === 'legal_version_stale') return { ok: false, errorKey: 'legalStale' }
      return {
        ok: false,
        errorKey: body.code === 'EMAIL_TAKEN' ? 'emailTaken' : 'alreadyUsed',
        loginHint: true,
      }
    }
    if (response.status === 410) {
      return { ok: false, errorKey: 'expired' }
    }
    if (response.status === 404) {
      return { ok: false, errorKey: 'invalidLink' }
    }
    if (response.status === 400) {
      const body = (await response.json().catch(() => ({}))) as { message?: string }
      return { ok: false, errorKey: 'genericError', detail: body.message }
    }
    return { ok: false, errorKey: 'somethingWentWrong' }
  }

  const body: unknown = await response.json()

  // A role that requires a second factor gets no session from the invite: the new
  // administrator sets up an authenticator first, on the same page sign-in would send them to.
  const challenge = mfaChallengeAnswer.safeParse(body)
  if (challenge.success) {
    const { purpose, challengeToken, expiresAt } = challenge.data.mfa
    await savePendingMfa({
      challengeToken,
      purpose,
      expiresAt: Date.parse(expiresAt),
      remember: false,
      from: '/dashboard',
    })
    return { ok: true, redirectTo: TWO_STEP_SETUP_PATH }
  }

  const result = body as AuthResult | { linked: true }

  if ('linked' in result) {
    // The account existed before this request (a mobile-only sign-up) and was attached to
    // the platform_admin role, not created — no session is minted for it here (see
    // admin-invite.service.ts#accept): a token issued in the same instant as the role's
    // revocation-watermark bump risks landing in the same whole second and being dead on
    // arrival. The person just proved they know this password; they sign in with it.
    return { ok: true, redirectTo: '/login?linked=success' }
  }

  await establishSessions(
    {
      accessToken: result.session.accessToken,
      refreshToken: result.session.refreshToken,
      expiresAt: result.session.expiresAt,
      user: result.session.user,
    },
    { remember: false },
  )

  return { ok: true, redirectTo: '/dashboard' }
}
