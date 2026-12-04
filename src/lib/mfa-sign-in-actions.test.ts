import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const establishSessions = vi.hoisted(() => vi.fn())
const readPendingMfa = vi.hoisted(() => vi.fn())
const clearPendingMfa = vi.hoisted(() => vi.fn())

vi.mock('./session', () => ({
  establishSessions,
  isDashboardRole: (role: string) => role !== 'user',
}))
vi.mock('./mfa-pending', () => ({ readPendingMfa, clearPendingMfa }))

import {
  confirmTwoStepSetupAction,
  startTwoStepSetupAction,
  verifyTwoStepAction,
} from './mfa-sign-in-actions'

const MFA_EXPIRES = '2026-12-02T22:00:00.000Z'

function pending(purpose: 'sign_in' | 'enrollment' = 'sign_in') {
  return {
    challengeToken: 'challenge-token',
    purpose,
    expiresAt: Date.now() + 60_000,
    remember: true,
    from: '/dashboard/bookings',
  }
}

function verified(role = 'platform_admin') {
  return {
    session: {
      accessToken: 'access',
      refreshToken: 'refresh',
      expiresAt: 1_900_000_000_000,
      user: { id: 'u1', email: 'a@spark.gr', role, emailVerified: true },
    },
    mfaSession: { token: 'mfa-session-token', expiresAt: MFA_EXPIRES },
  }
}

function respond(status: number, body?: unknown, headers?: Record<string, string>) {
  return vi.fn().mockResolvedValue(
    new Response(body === undefined ? null : JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json', ...headers },
    }),
  )
}

const sentBody = (fetchMock: ReturnType<typeof vi.fn>) =>
  JSON.parse((fetchMock.mock.calls[0]![1] as RequestInit).body as string)

beforeEach(() => {
  establishSessions.mockReset()
  clearPendingMfa.mockReset().mockResolvedValue(undefined)
  readPendingMfa.mockReset().mockResolvedValue(pending())
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('verifyTwoStepAction', () => {
  it('redeems the pending challenge and stores the session beside its MFA token', async () => {
    const fetchMock = respond(200, verified())
    vi.stubGlobal('fetch', fetchMock)

    const result = await verifyTwoStepAction({ code: '123456' })

    expect(result).toEqual({ ok: true, redirectTo: '/dashboard/bookings' })
    expect(sentBody(fetchMock)).toEqual({ challengeToken: 'challenge-token', code: '123456' })
    expect(establishSessions).toHaveBeenCalledWith(
      expect.objectContaining({ accessToken: 'access', mfaToken: 'mfa-session-token' }),
      { remember: true, notAfter: Date.parse(MFA_EXPIRES) },
    )
    expect(clearPendingMfa).toHaveBeenCalled()
  })

  it('sends a recovery code in its own field', async () => {
    const fetchMock = respond(200, verified())
    vi.stubGlobal('fetch', fetchMock)

    await verifyTwoStepAction({ recoveryCode: 'abcde-23456' })

    expect(sentBody(fetchMock)).toEqual({
      challengeToken: 'challenge-token',
      recoveryCode: 'abcde-23456',
    })
  })

  it.each([
    [{ code: '12345' }],
    [{ code: 'abcdef' }],
    [{ recoveryCode: 'short' }],
    [{ code: '123456', recoveryCode: 'ABCDE-23456' }],
  ])('refuses %j without calling the API', async (input) => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)

    await expect(verifyTwoStepAction(input as never)).resolves.toEqual({
      ok: false,
      errorKey: 'codeInvalid',
    })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('sends the person back to the password when there is no pending sign-in', async () => {
    readPendingMfa.mockResolvedValue(null)
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)

    await expect(verifyTwoStepAction({ code: '123456' })).resolves.toEqual({
      ok: false,
      errorKey: 'challengeExpired',
    })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('never redeems an enrolment challenge as a sign-in', async () => {
    readPendingMfa.mockResolvedValue(pending('enrollment'))
    vi.stubGlobal('fetch', vi.fn())

    await expect(verifyTwoStepAction({ code: '123456' })).resolves.toMatchObject({
      errorKey: 'challengeExpired',
    })
  })

  it('keeps the challenge for another try after a wrong code', async () => {
    vi.stubGlobal('fetch', respond(403, { code: 'MFA_CODE_INVALID', message: 'no' }))

    await expect(verifyTwoStepAction({ code: '123456' })).resolves.toEqual({
      ok: false,
      errorKey: 'codeInvalid',
    })
    expect(clearPendingMfa).not.toHaveBeenCalled()
    expect(establishSessions).not.toHaveBeenCalled()
  })

  it('drops a challenge the API no longer honours', async () => {
    vi.stubGlobal('fetch', respond(401, { code: 'MFA_CHALLENGE_INVALID' }))

    await expect(verifyTwoStepAction({ code: '123456' })).resolves.toEqual({
      ok: false,
      errorKey: 'challengeExpired',
    })
    expect(clearPendingMfa).toHaveBeenCalled()
  })

  it('passes the lock on with the time left', async () => {
    vi.stubGlobal('fetch', respond(429, { code: 'MFA_LOCKED' }, { 'Retry-After': '900' }))

    await expect(verifyTwoStepAction({ code: '123456' })).resolves.toEqual({
      ok: false,
      errorKey: 'tooManyAttempts',
      retryAfter: 900,
    })
  })

  it('answers a refused account as generically as a wrong password', async () => {
    vi.stubGlobal('fetch', respond(403, { message: 'operator suspended' }))

    await expect(verifyTwoStepAction({ code: '123456' })).resolves.toEqual({
      ok: false,
      errorKey: 'refused',
    })
  })

  it('refuses an account with no dashboard role even after the factor checks out', async () => {
    vi.stubGlobal('fetch', respond(200, verified('user')))

    await expect(verifyTwoStepAction({ code: '123456' })).resolves.toMatchObject({
      errorKey: 'refused',
    })
    expect(establishSessions).not.toHaveBeenCalled()
  })

  it('treats an outage or an answer of the wrong shape as a failure, storing nothing', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('down')))
    await expect(verifyTwoStepAction({ code: '123456' })).resolves.toMatchObject({
      errorKey: 'failed',
    })

    vi.stubGlobal('fetch', respond(200, { session: { accessToken: 'x' } }))
    await expect(verifyTwoStepAction({ code: '123456' })).resolves.toMatchObject({
      errorKey: 'failed',
    })
    expect(establishSessions).not.toHaveBeenCalled()
  })
})

describe('the forced enrolment actions', () => {
  beforeEach(() => {
    readPendingMfa.mockResolvedValue(pending('enrollment'))
  })

  it('starts the setup with the pending challenge and returns what the page shows', async () => {
    const fetchMock = respond(200, {
      otpauthUri: 'otpauth://totp/sPark:a%40spark.gr?secret=ABC',
      secret: 'JBSWY3DPEHPK3PXP',
      expiresAt: MFA_EXPIRES,
    })
    vi.stubGlobal('fetch', fetchMock)

    await expect(startTwoStepSetupAction()).resolves.toEqual({
      ok: true,
      otpauthUri: 'otpauth://totp/sPark:a%40spark.gr?secret=ABC',
      secret: 'JBSWY3DPEHPK3PXP',
    })
    expect(sentBody(fetchMock)).toEqual({ challengeToken: 'challenge-token' })
  })

  it('signs in on a confirmed code and hands the recovery codes to the page once', async () => {
    vi.stubGlobal(
      'fetch',
      respond(200, { ...verified(), recoveryCodes: ['ABCDE-23456', 'FGHJK-34567'] }),
    )

    await expect(confirmTwoStepSetupAction('123456')).resolves.toEqual({
      ok: true,
      recoveryCodes: ['ABCDE-23456', 'FGHJK-34567'],
      redirectTo: '/dashboard/bookings',
    })
    expect(establishSessions).toHaveBeenCalledWith(
      expect.objectContaining({ mfaToken: 'mfa-session-token' }),
      expect.anything(),
    )
  })

  it('leaves the pending cookie, or the re-render sends the page to /login before the codes show', async () => {
    vi.stubGlobal('fetch', respond(200, { ...verified(), recoveryCodes: ['ABCDE-23456'] }))

    await confirmTwoStepSetupAction('123456')

    expect(clearPendingMfa).not.toHaveBeenCalled()
  })

  it('asks for a fresh setup when the started one expired', async () => {
    vi.stubGlobal('fetch', respond(409, { code: 'MFA_ENROLLMENT_NOT_STARTED' }))

    await expect(confirmTwoStepSetupAction('123456')).resolves.toEqual({
      ok: false,
      errorKey: 'setupExpired',
    })
  })

  it('never starts a setup from a sign-in challenge', async () => {
    readPendingMfa.mockResolvedValue(pending('sign_in'))
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)

    await expect(startTwoStepSetupAction()).resolves.toMatchObject({
      errorKey: 'challengeExpired',
    })
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
