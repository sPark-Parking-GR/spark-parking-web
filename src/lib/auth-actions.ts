'use server'

import { redirect } from 'next/navigation'
import { z } from 'zod'
import { clearAllSessions, establishSessions, getActiveSession, isDashboardRole } from './session'
import { MFA_SESSION_HEADER, type AuthResult } from '@spark/types'
import { emailField } from '@/lib/email-schema'
import { savePendingMfa, TWO_STEP_SETUP_PATH } from '@/lib/mfa-pending'
import { mfaChallengeAnswer } from '@/lib/mfa-schema'
import { parseRetryAfter } from '@/lib/retry-after'
import { safeReturnPath } from '@/lib/safe-return-path'
import { forwardingFetch } from './forwarding-fetch'

const BASE_URL = process.env['NEXT_PUBLIC_API_URL'] ?? 'http://127.0.0.1:3001/api/v1'

const LOGIN_PATH = '/login'

const signInSchema = z.object({
  email: emailField(),
  password: z.string().min(1),
})

const rememberSchema = z.object({ remember: z.boolean().optional() }).nullish()

export type SignInInput = z.infer<typeof signInSchema>

export type SignInErrorKey =
  'credentialsInvalid' | 'invalidCredentials' | 'signInFailed' | 'tooManyAttempts'

/**
 * `mfa: 'code'`: the password was right and the account must now prove its second factor, on
 * the same card. `mfa: 'enroll'`: it must set one up first, on the page named. Neither carries a
 * session: the API holds it back until the factor is proved.
 */
export type SignInResult =
  | { ok: true; redirectTo: string }
  | { ok: true; mfa: 'code' }
  | { ok: true; mfa: 'enroll'; redirectTo: string }
  | { ok: false; errorKey: SignInErrorKey; retryAfter?: number }

const SIGN_IN_TIMEOUT_MS = 20_000
const MAX_RETRY_AFTER_SECONDS = 3600

export async function signInAction(
  input: SignInInput,
  from?: string,
  options?: { remember?: boolean } | null,
): Promise<SignInResult> {
  // Server-action arguments are attacker-controlled; anything but a literal `true` is off.
  const rememberOption = rememberSchema.safeParse(options).data?.remember === true

  const parsed = signInSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, errorKey: 'credentialsInvalid' }
  }

  let body: unknown
  try {
    const response = await forwardingFetch(`${BASE_URL}/auth/sign-in`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(parsed.data),
      cache: 'no-store',
      signal: AbortSignal.timeout(SIGN_IN_TIMEOUT_MS),
    })

    if (response.status === 429) {
      return {
        ok: false,
        errorKey: 'tooManyAttempts',
        retryAfter: parseRetryAfter(response.headers.get('Retry-After'), MAX_RETRY_AFTER_SECONDS),
      }
    }
    if (response.status >= 500) {
      return { ok: false, errorKey: 'signInFailed' }
    }
    if (!response.ok) {
      // 401/403 and any other 4xx stay one generic message: it must not reveal whether the
      // address exists or why the account was refused.
      return { ok: false, errorKey: 'invalidCredentials' }
    }

    body = await response.json()
  } catch {
    return { ok: false, errorKey: 'signInFailed' }
  }

  // The challenge token goes into an httpOnly cookie, never back to the browser: it is half of
  // a sign-in, and the page only needs to know which step comes next.
  const challenge = mfaChallengeAnswer.safeParse(body)
  if (challenge.success) {
    const { purpose, challengeToken, expiresAt } = challenge.data.mfa
    await savePendingMfa({
      challengeToken,
      purpose,
      expiresAt: Date.parse(expiresAt),
      remember: rememberOption,
      from: safeReturnPath(from),
    })
    return purpose === 'sign_in'
      ? { ok: true, mfa: 'code' }
      : { ok: true, mfa: 'enroll', redirectTo: TWO_STEP_SETUP_PATH }
  }

  const result = body as AuthResult

  if (!isDashboardRole(result.session.user.role)) {
    // Same answer as a wrong password: a distinct one would tell someone holding stolen
    // credentials that they are valid and what kind of account they belong to.
    return { ok: false, errorKey: 'invalidCredentials' }
  }

  await establishSessions(
    {
      accessToken: result.session.accessToken,
      refreshToken: result.session.refreshToken,
      expiresAt: result.session.expiresAt,
      user: result.session.user,
    },
    { remember: rememberOption },
  )

  return { ok: true, redirectTo: safeReturnPath(from) }
}

export async function signOutAction(): Promise<void> {
  const session = await getActiveSession()
  const accessToken = session.accessToken

  if (accessToken) {
    // The API signs an account with a second factor out only beside its MFA session token.
    const headers: Record<string, string> = {
      Authorization: `Bearer ${accessToken}`,
    }
    if (session.mfaToken) headers[MFA_SESSION_HEADER] = session.mfaToken
    try {
      await forwardingFetch(`${BASE_URL}/auth/sign-out`, {
        method: 'POST',
        headers,
        cache: 'no-store',
      })
    } catch {
      // best-effort: clear the local session regardless of API outcome
    }
  }

  await clearAllSessions()
  redirect(LOGIN_PATH)
}
