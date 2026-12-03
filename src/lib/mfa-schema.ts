import { z } from 'zod'
import { MFA_CODE_DIGITS, USER_ROLES, type UserRole } from '@spark/types'

/** What a person types from their authenticator. */
export const mfaCodeField = z
  .string()
  .trim()
  .regex(new RegExp(`^\\d{${MFA_CODE_DIGITS}}$`))

/** What a person types from their printout; the API normalises case, spaces and the hyphen. */
export const recoveryCodeField = z.string().trim().min(10).max(32)

/** Exactly one of the two, as the API takes them. */
export const mfaFactorInput = z.union([
  z.object({ code: mfaCodeField }).strict(),
  z.object({ recoveryCode: recoveryCodeField }).strict(),
])

export type MfaFactorInput = z.infer<typeof mfaFactorInput>

// The API's answers cross a trust boundary on their way into the session cookie, so each one
// is checked for the shape this app relies on before anything is stored.
const role = z.custom<UserRole>(
  (value) => typeof value === 'string' && (USER_ROLES as string[]).includes(value),
)

export const authSessionSchema = z.object({
  accessToken: z.string().min(1),
  refreshToken: z.string().min(1),
  expiresAt: z.number(),
  user: z.object({
    id: z.string().min(1),
    email: z.string().min(1),
    role,
    emailVerified: z.boolean(),
    displayName: z.string().optional(),
    avatarUrl: z.string().optional(),
  }),
})

export const mfaChallengeAnswer = z.object({
  mfa: z.object({
    purpose: z.enum(['sign_in', 'enrollment']),
    challengeToken: z.string().min(1),
    expiresAt: z.string().datetime(),
  }),
})

export const mfaVerifiedAnswer = z.object({
  session: authSessionSchema,
  mfaSession: z.object({ token: z.string().min(1), expiresAt: z.string().datetime() }),
})

export const mfaEnrolledAnswer = mfaVerifiedAnswer.extend({
  recoveryCodes: z.array(z.string().min(1)).min(1),
})

export const mfaEnrollmentStartAnswer = z.object({
  otpauthUri: z.string().startsWith('otpauth://totp/'),
  secret: z.string().regex(/^[A-Z2-7]+$/),
})

export const recoveryCodesAnswer = z.object({ recoveryCodes: z.array(z.string().min(1)).min(1) })
