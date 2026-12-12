'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { apiFetch, ApiError, AuthRequiredError } from './api'
import {
  mfaCodeField,
  mfaEnrollmentStartAnswer,
  mfaFactorInput,
  recoveryCodesAnswer,
  type MfaFactorInput,
} from './mfa-schema'
import { clearAllSessions } from './session'

const PROFILE_PATH = '/dashboard/profile'

export type TwoStepManageErrorKey =
  'codeInvalid' | 'setupExpired' | 'tooManyAttempts' | 'requiredForRole' | 'failed'

type Failure = { ok: false; errorKey: TwoStepManageErrorKey }

function failureOf(err: unknown): Failure {
  if (err instanceof AuthRequiredError) redirect('/login')
  if (err instanceof ApiError) {
    if (err.code === 'MFA_CODE_INVALID' || err.status === 400) {
      return { ok: false, errorKey: 'codeInvalid' }
    }
    if (err.code === 'MFA_REQUIRED_FOR_ROLE') return { ok: false, errorKey: 'requiredForRole' }
    if (err.code === 'MFA_ENROLLMENT_NOT_STARTED' || err.code === 'MFA_ALREADY_ENABLED') {
      return { ok: false, errorKey: 'setupExpired' }
    }
    if (err.status === 429) return { ok: false, errorKey: 'tooManyAttempts' }
  }
  return { ok: false, errorKey: 'failed' }
}

/** Opting in from the profile, step one: a new secret for the authenticator. */
export async function startOwnTwoStepSetupAction(): Promise<
  { ok: true; otpauthUri: string; secret: string } | Failure
> {
  try {
    const answer = mfaEnrollmentStartAnswer.safeParse(
      await apiFetch<unknown>('/auth/mfa/enrollment', { method: 'POST' }),
    )
    if (!answer.success) return { ok: false, errorKey: 'failed' }
    return { ok: true, otpauthUri: answer.data.otpauthUri, secret: answer.data.secret }
  } catch (err) {
    return failureOf(err)
  }
}

/**
 * Step two. From here the API refuses this session — it never proved the new factor — so the
 * cookies go now and the person signs in again with password and code, which also shows the
 * new authenticator works. The recovery codes only pass through, to be shown once.
 */
export async function confirmOwnTwoStepSetupAction(
  code: string,
): Promise<{ ok: true; recoveryCodes: string[] } | Failure> {
  const parsed = mfaCodeField.safeParse(code)
  if (!parsed.success) return { ok: false, errorKey: 'codeInvalid' }

  let recoveryCodes: string[]
  try {
    const answer = recoveryCodesAnswer.safeParse(
      await apiFetch<unknown>('/auth/mfa/enrollment/confirm', {
        method: 'POST',
        body: JSON.stringify({ code: parsed.data }),
      }),
    )
    if (!answer.success) return { ok: false, errorKey: 'failed' }
    recoveryCodes = answer.data.recoveryCodes
  } catch (err) {
    return failureOf(err)
  }

  await clearAllSessions()
  return { ok: true, recoveryCodes }
}

export async function regenerateRecoveryCodesAction(
  code: string,
): Promise<{ ok: true; recoveryCodes: string[] } | Failure> {
  const parsed = mfaCodeField.safeParse(code)
  if (!parsed.success) return { ok: false, errorKey: 'codeInvalid' }

  try {
    const answer = recoveryCodesAnswer.safeParse(
      await apiFetch<unknown>('/auth/mfa/recovery-codes', {
        method: 'POST',
        body: JSON.stringify({ code: parsed.data }),
      }),
    )
    if (!answer.success) return { ok: false, errorKey: 'failed' }
    revalidatePath(PROFILE_PATH)
    return { ok: true, recoveryCodes: answer.data.recoveryCodes }
  } catch (err) {
    return failureOf(err)
  }
}

export async function disableTwoStepAction(input: MfaFactorInput): Promise<{ ok: true } | Failure> {
  const factor = mfaFactorInput.safeParse(input)
  if (!factor.success) return { ok: false, errorKey: 'codeInvalid' }

  try {
    await apiFetch<void>('/auth/mfa/disable', {
      method: 'POST',
      body: JSON.stringify(factor.data),
    })
  } catch (err) {
    return failureOf(err)
  }
  revalidatePath(PROFILE_PATH)
  return { ok: true }
}
