'use server'

import { forwardingFetch } from './forwarding-fetch'
import { clearPendingMfa, readPendingMfa, type PendingMfa } from './mfa-pending'
import {
  mfaCodeField,
  mfaEnrolledAnswer,
  mfaEnrollmentStartAnswer,
  mfaFactorInput,
  mfaVerifiedAnswer,
  type MfaFactorInput,
} from './mfa-schema'
import { parseRetryAfter } from './retry-after'
import { establishSessions, isDashboardRole } from './session'

const BASE_URL = process.env['NEXT_PUBLIC_API_URL'] ?? 'http://127.0.0.1:3001/api/v1'
const REQUEST_TIMEOUT_MS = 20_000
// The API's longest lock on a second factor.
const MAX_RETRY_AFTER_SECONDS = 24 * 60 * 60
const DEFAULT_LANDING = '/dashboard'

/**
 * `challengeExpired`: the half-finished sign-in is gone (expired, used up, redeemed) and the
 * password step comes next. `refused`: the factor checked out but the account may not sign in
 * here — answered as generically as a wrong password, for the same reason.
 */
export type TwoStepErrorKey =
  'codeInvalid' | 'challengeExpired' | 'setupExpired' | 'tooManyAttempts' | 'refused' | 'failed'

type Failure = { ok: false; errorKey: TwoStepErrorKey; retryAfter?: number }

export type VerifyTwoStepResult = { ok: true; redirectTo: string } | Failure

export type StartTwoStepSetupResult = { ok: true; otpauthUri: string; secret: string } | Failure

export type ConfirmTwoStepSetupResult =
  { ok: true; recoveryCodes: string[]; redirectTo: string } | Failure

async function post(path: string, body: unknown): Promise<Response | null> {
  const url = `${BASE_URL}${path}`
  try {
    return await forwardingFetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      cache: 'no-store',
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    })
  } catch {
    return null
  }
}

async function failureOf(response: Response | null): Promise<Failure> {
  if (!response || response.status >= 500) return { ok: false, errorKey: 'failed' }
  if (response.status === 429) {
    return {
      ok: false,
      errorKey: 'tooManyAttempts',
      retryAfter: parseRetryAfter(response.headers.get('Retry-After'), MAX_RETRY_AFTER_SECONDS),
    }
  }
  const { code } = (await response.json().catch(() => ({}))) as { code?: unknown }
  if (code === 'MFA_CODE_INVALID' || response.status === 400) {
    return { ok: false, errorKey: 'codeInvalid' }
  }
  if (code === 'MFA_ENROLLMENT_NOT_STARTED') return { ok: false, errorKey: 'setupExpired' }
  await clearPendingMfa()
  // 401: the challenge is gone; 409: it was overtaken (enrolled in another tab). Both mean
  // "sign in again". Anything else is the account being refused after all.
  const restart = response.status === 401 || response.status === 409
  return { ok: false, errorKey: restart ? 'challengeExpired' : 'refused' }
}

async function pendingFor(purpose: PendingMfa['purpose']): Promise<PendingMfa | null> {
  const pending = await readPendingMfa()
  return pending?.purpose === purpose ? pending : null
}

async function json(response: Response): Promise<unknown> {
  return response.json().catch(() => null)
}

/**
 * Stores the session the second factor released, with the MFA session token beside it, and ends
 * the web session no later than the API stops honouring that proof.
 */
async function signInWith(
  pending: PendingMfa,
  answer: ReturnType<typeof mfaVerifiedAnswer.parse>,
  { keepPending = false }: { keepPending?: boolean } = {},
): Promise<{ ok: true; redirectTo: string } | Failure> {
  const { session, mfaSession } = answer
  // Dropping the cookie re-renders the setup page, which then bounces a person with no pending
  // enrolment to /login before the recovery codes are shown. The challenge is spent, so a cookie
  // left to expire is inert.
  if (!keepPending) await clearPendingMfa()
  if (!isDashboardRole(session.user.role)) return { ok: false, errorKey: 'refused' }
  await establishSessions(
    {
      accessToken: session.accessToken,
      refreshToken: session.refreshToken,
      expiresAt: session.expiresAt,
      user: session.user,
      mfaToken: mfaSession.token,
    },
    { remember: pending.remember, notAfter: Date.parse(mfaSession.expiresAt) },
  )
  return { ok: true, redirectTo: pending.from ?? DEFAULT_LANDING }
}

/** The code step of sign-in: the authenticator's code, or one recovery code. */
export async function verifyTwoStepAction(input: MfaFactorInput): Promise<VerifyTwoStepResult> {
  const factor = mfaFactorInput.safeParse(input)
  if (!factor.success) return { ok: false, errorKey: 'codeInvalid' }
  const pending = await pendingFor('sign_in')
  if (!pending) return { ok: false, errorKey: 'challengeExpired' }

  const response = await post('/auth/mfa/challenge/verify', {
    challengeToken: pending.challengeToken,
    ...factor.data,
  })
  if (!response?.ok) return failureOf(response)
  const answer = mfaVerifiedAnswer.safeParse(await json(response))
  if (!answer.success) return { ok: false, errorKey: 'failed' }
  return signInWith(pending, answer.data)
}

/** Forced enrolment, step one: a new secret for the authenticator. Starting again replaces it. */
export async function startTwoStepSetupAction(): Promise<StartTwoStepSetupResult> {
  const pending = await pendingFor('enrollment')
  if (!pending) return { ok: false, errorKey: 'challengeExpired' }

  const response = await post('/auth/mfa/challenge/enrollment', {
    challengeToken: pending.challengeToken,
  })
  if (!response?.ok) return failureOf(response)
  const answer = mfaEnrollmentStartAnswer.safeParse(await json(response))
  if (!answer.success) return { ok: false, errorKey: 'failed' }
  return { ok: true, otpauthUri: answer.data.otpauthUri, secret: answer.data.secret }
}

/**
 * Forced enrolment, step two: a code from the new authenticator turns it on and signs the person
 * in. The recovery codes pass through to the page once, to be shown; nothing here keeps them.
 */
export async function confirmTwoStepSetupAction(code: string): Promise<ConfirmTwoStepSetupResult> {
  const parsed = mfaCodeField.safeParse(code)
  if (!parsed.success) return { ok: false, errorKey: 'codeInvalid' }
  const pending = await pendingFor('enrollment')
  if (!pending) return { ok: false, errorKey: 'challengeExpired' }

  const response = await post('/auth/mfa/challenge/enrollment/confirm', {
    challengeToken: pending.challengeToken,
    code: parsed.data,
  })
  if (!response?.ok) return failureOf(response)
  const answer = mfaEnrolledAnswer.safeParse(await json(response))
  if (!answer.success) return { ok: false, errorKey: 'failed' }
  const signedIn = await signInWith(pending, answer.data, { keepPending: true })
  if (!signedIn.ok) return signedIn
  return { ok: true, recoveryCodes: answer.data.recoveryCodes, redirectTo: signedIn.redirectTo }
}
