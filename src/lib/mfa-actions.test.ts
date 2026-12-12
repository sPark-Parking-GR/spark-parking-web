import { beforeEach, describe, expect, it, vi } from 'vitest'

const apiFetch = vi.hoisted(() => vi.fn())
const clearAllSessions = vi.hoisted(() => vi.fn())

vi.mock('./api', () => {
  class ApiError extends Error {
    constructor(
      message: string,
      readonly status: number,
      readonly errors?: unknown,
      readonly code?: string,
    ) {
      super(message)
    }
  }
  class AuthRequiredError extends Error {}
  return { apiFetch, ApiError, AuthRequiredError }
})
vi.mock('./session', () => ({ clearAllSessions }))
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))
vi.mock('next/navigation', () => ({
  redirect: (to: string) => {
    throw new Error(`redirect:${to}`)
  },
}))

import { ApiError, AuthRequiredError } from './api'
import {
  confirmOwnTwoStepSetupAction,
  disableTwoStepAction,
  regenerateRecoveryCodesAction,
  startOwnTwoStepSetupAction,
} from './mfa-actions'

const CODES = ['ABCDE-23456', 'FGHJK-34567']

beforeEach(() => {
  apiFetch.mockReset()
  clearAllSessions.mockReset().mockResolvedValue(undefined)
})

describe('profile two-step actions', () => {
  it('starts a setup and returns only what the page shows', async () => {
    apiFetch.mockResolvedValue({
      otpauthUri: 'otpauth://totp/sPark:a?secret=ABC',
      secret: 'JBSWY3DPEHPK3PXP',
      expiresAt: '2026-12-02T10:15:00.000Z',
    })

    await expect(startOwnTwoStepSetupAction()).resolves.toEqual({
      ok: true,
      otpauthUri: 'otpauth://totp/sPark:a?secret=ABC',
      secret: 'JBSWY3DPEHPK3PXP',
    })
    expect(apiFetch).toHaveBeenCalledWith('/auth/mfa/enrollment', { method: 'POST' })
  })

  it('ends this session once the factor is on, since the API no longer accepts it', async () => {
    apiFetch.mockResolvedValue({ recoveryCodes: CODES })

    await expect(confirmOwnTwoStepSetupAction(' 123456 ')).resolves.toEqual({
      ok: true,
      recoveryCodes: CODES,
    })
    expect(apiFetch).toHaveBeenCalledWith('/auth/mfa/enrollment/confirm', {
      method: 'POST',
      body: JSON.stringify({ code: '123456' }),
    })
    expect(clearAllSessions).toHaveBeenCalled()
  })

  it('keeps the session when the code was wrong', async () => {
    apiFetch.mockRejectedValue(new ApiError('no', 403, undefined, 'MFA_CODE_INVALID'))

    await expect(confirmOwnTwoStepSetupAction('123456')).resolves.toEqual({
      ok: false,
      errorKey: 'codeInvalid',
    })
    expect(clearAllSessions).not.toHaveBeenCalled()
  })

  it.each([['12345'], ['abcdef'], ['']])(
    'refuses the code %j without calling the API',
    async (code) => {
      await expect(regenerateRecoveryCodesAction(code)).resolves.toEqual({
        ok: false,
        errorKey: 'codeInvalid',
      })
      expect(apiFetch).not.toHaveBeenCalled()
    },
  )

  it('returns the new recovery codes', async () => {
    apiFetch.mockResolvedValue({ recoveryCodes: CODES })

    await expect(regenerateRecoveryCodesAction('123456')).resolves.toEqual({
      ok: true,
      recoveryCodes: CODES,
    })
  })

  it('turns the factor off with exactly one factor in the body', async () => {
    apiFetch.mockResolvedValue(undefined)

    await expect(disableTwoStepAction({ recoveryCode: 'abcde-23456' })).resolves.toEqual({
      ok: true,
    })
    expect(apiFetch).toHaveBeenCalledWith('/auth/mfa/disable', {
      method: 'POST',
      body: JSON.stringify({ recoveryCode: 'abcde-23456' }),
    })
  })

  it.each([
    [new ApiError('no', 403, undefined, 'MFA_REQUIRED_FOR_ROLE'), 'requiredForRole'],
    [new ApiError('slow down', 429, undefined, 'MFA_LOCKED'), 'tooManyAttempts'],
    [new ApiError('gone', 409, undefined, 'MFA_ENROLLMENT_NOT_STARTED'), 'setupExpired'],
    [new ApiError('boom', 500), 'failed'],
  ])('maps %o to %s', async (error, errorKey) => {
    apiFetch.mockRejectedValue(error)

    await expect(disableTwoStepAction({ code: '123456' })).resolves.toEqual({
      ok: false,
      errorKey,
    })
  })

  it('sends a caller whose session has lapsed to sign in', async () => {
    apiFetch.mockRejectedValue(new AuthRequiredError())

    await expect(disableTwoStepAction({ code: '123456' })).rejects.toThrow('redirect:/login')
  })
})
