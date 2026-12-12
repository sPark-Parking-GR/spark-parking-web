import type { AuthResult } from './auth'

/**
 * Two-step verification (TOTP, RFC 6238) for portal accounts.
 *
 * Public contract between the API and the web BFF, duplicated byte for byte into the other
 * repo's vendor/types. A password alone never yields a session for an account that has, or
 * must have, a second factor: sign-in answers with a challenge instead, and every request
 * such an account makes afterwards carries the MFA session token in MFA_SESSION_HEADER
 * beside the provider's bearer token. The API refuses the bearer token alone.
 */

/** Where the BFF sends the MFA session token, next to `Authorization: Bearer`. */
export const MFA_SESSION_HEADER = 'x-mfa-token'

export const MFA_CODE_DIGITS = 6

export const MFA_RECOVERY_CODE_COUNT = 10

/** Machine-readable refusals, in the `code` field of the API's error body. */
export const MFA_ERROR_CODES = [
  /** The account has a second factor and this request did not prove it. */
  'MFA_REQUIRED',
  /** The account's role requires a second factor and it has none yet. */
  'MFA_ENROLLMENT_REQUIRED',
  'MFA_CODE_INVALID',
  /** The challenge is unknown, expired, used up or already redeemed: sign in again. */
  'MFA_CHALLENGE_INVALID',
  /** Too many wrong codes; Retry-After says when to try again. */
  'MFA_LOCKED',
  'MFA_ALREADY_ENABLED',
  'MFA_NOT_ENABLED',
  'MFA_ENROLLMENT_NOT_STARTED',
  /** Turning the second factor off is refused because the role requires it. */
  'MFA_REQUIRED_FOR_ROLE',
  /** The role cannot hold a second factor at all. */
  'MFA_NOT_AVAILABLE',
] as const

export type MfaErrorCode = (typeof MFA_ERROR_CODES)[number]

/** `enrollment`: the account must set up its authenticator before it gets a session. */
export type MfaChallengePurpose = 'sign_in' | 'enrollment'

/** POST /auth/sign-in when the password was right and a second factor is still due. */
export interface MfaSignInChallenge {
  mfa: {
    purpose: MfaChallengePurpose
    challengeToken: string
    /** ISO-8601. */
    expiresAt: string
  }
}

/** Proof that the session passed its second factor. */
export interface MfaSessionGrant {
  token: string
  /** ISO-8601. Past it the person signs in again, password and code. */
  expiresAt: string
}

/** POST /auth/mfa/challenge/verify. */
export interface MfaVerifiedSignIn extends AuthResult {
  mfaSession: MfaSessionGrant
}

/** POST /auth/mfa/challenge/enrollment/confirm. The codes are shown once and never again. */
export interface MfaEnrolledSignIn extends MfaVerifiedSignIn {
  recoveryCodes: string[]
}

/** POST /auth/mfa/enrollment and /auth/mfa/challenge/enrollment. Shown once. */
export interface MfaEnrollmentStart {
  otpauthUri: string
  /** The same secret in base32, for typing into an authenticator by hand. */
  secret: string
  /** ISO-8601: confirm a code before this, or start again. */
  expiresAt: string
}

/** POST /auth/mfa/enrollment/confirm and /auth/mfa/recovery-codes. Shown once. */
export interface MfaRecoveryCodes {
  recoveryCodes: string[]
}

/** GET /auth/mfa. */
export interface MfaStatus {
  enabled: boolean
  /** ISO-8601. */
  enabledAt: string | null
  /** The role (or an administrator's reset) requires a second factor, so it cannot be turned off. */
  required: boolean
  recoveryCodesRemaining: number
}
