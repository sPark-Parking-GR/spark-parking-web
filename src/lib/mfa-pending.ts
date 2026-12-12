import { cookies } from 'next/headers'
import { getIronSession, type SessionOptions } from 'iron-session'
import type { MfaChallengePurpose } from '@spark/types'
import { getSessionPassword } from './session'

/**
 * A sign-in that got the password right and still owes its second factor: the API's challenge
 * token, held server-side between the password step and the code (or enrolment) step so it never
 * reaches browser JavaScript. It is not a session and opens nothing by itself — the API redeems
 * it once, within minutes, and only with a valid code.
 */
export interface PendingMfa {
  challengeToken: string
  purpose: MfaChallengePurpose
  /** Epoch ms; the API's own expiry for the challenge. */
  expiresAt: number
  remember: boolean
  from?: string
}

/** Where a sign-in that must first set up its authenticator continues. Under /login, see below. */
export const TWO_STEP_SETUP_PATH = '/login/two-step'

// The longest the API keeps a challenge (enrolment). A sign-in challenge expires sooner, and
// readPendingMfa enforces each one's own expiry.
const PENDING_TTL_SECONDS = 15 * 60

// Scoped to /login: the code step and the enrolment page live under it, and nothing else needs
// to see it. Strict, because the only legitimate request carrying it is one this site made.
const pendingOptions: SessionOptions = {
  cookieName: 'spark_mfa_pending',
  get password() {
    return getSessionPassword()
  },
  ttl: PENDING_TTL_SECONDS,
  cookieOptions: {
    httpOnly: true,
    secure: process.env['NODE_ENV'] === 'production',
    sameSite: 'strict',
    path: '/login',
    maxAge: PENDING_TTL_SECONDS,
  },
}

async function pendingSession() {
  return getIronSession<Partial<PendingMfa>>(await cookies(), pendingOptions)
}

export async function savePendingMfa(pending: PendingMfa): Promise<void> {
  const session = await pendingSession()
  session.challengeToken = pending.challengeToken
  session.purpose = pending.purpose
  session.expiresAt = pending.expiresAt
  session.remember = pending.remember
  if (pending.from === undefined) delete session.from
  else session.from = pending.from
  await session.save()
}

/** The pending sign-in, or null once it is gone or past the API's expiry for it. */
export async function readPendingMfa(now: number = Date.now()): Promise<PendingMfa | null> {
  const session = await pendingSession()
  const { challengeToken, purpose, expiresAt, remember, from } = session
  if (!challengeToken || !purpose || typeof expiresAt !== 'number' || now >= expiresAt) return null
  return {
    challengeToken,
    purpose,
    expiresAt,
    remember: remember === true,
    ...(from ? { from } : {}),
  }
}

export async function clearPendingMfa(): Promise<void> {
  const session = await pendingSession()
  session.destroy()
}
