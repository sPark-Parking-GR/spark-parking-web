import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const getActiveSession = vi.hoisted(() => vi.fn())
const persistSession = vi.hoisted(() => vi.fn())

vi.mock('./session', () => ({ getActiveSession, persistSession }))

import { apiFetch, ApiError, AuthRequiredError } from './api'

function session(mfaToken?: string) {
  return {
    accessToken: 'access',
    refreshToken: 'refresh',
    expiresAt: Date.now() + 10 * 60_000,
    user: { id: 'u1', email: 'a@spark.gr', role: 'platform_admin', emailVerified: true },
    ...(mfaToken ? { mfaToken } : {}),
    destroy: vi.fn(),
  }
}

function reply(status: number, body?: unknown) {
  return new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

const headersOf = (fetchMock: ReturnType<typeof vi.fn>, call = 0) =>
  (fetchMock.mock.calls[call]![1] as RequestInit).headers as Headers

beforeEach(() => {
  getActiveSession.mockReset()
  persistSession.mockReset().mockResolvedValue(undefined)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('apiFetch and the second factor', () => {
  it('sends the MFA session token beside the bearer token', async () => {
    getActiveSession.mockResolvedValue(session('mfa-proof'))
    const fetchMock = vi.fn().mockResolvedValue(reply(200, { ok: true }))
    vi.stubGlobal('fetch', fetchMock)

    await apiFetch('/auth/mfa')

    expect(headersOf(fetchMock).get('authorization')).toBe('Bearer access')
    expect(headersOf(fetchMock).get('x-mfa-token')).toBe('mfa-proof')
  })

  it('sends no MFA header for a session that has none', async () => {
    getActiveSession.mockResolvedValue(session())
    const fetchMock = vi.fn().mockResolvedValue(reply(200, { ok: true }))
    vi.stubGlobal('fetch', fetchMock)

    await apiFetch('/facilities')

    expect(headersOf(fetchMock).has('x-mfa-token')).toBe(false)
  })

  it.each(['MFA_REQUIRED', 'MFA_ENROLLMENT_REQUIRED'])(
    'ends the session on %s instead of refreshing a token that cannot cure it',
    async (code) => {
      const active = session('expired-proof')
      getActiveSession.mockResolvedValue(active)
      const fetchMock = vi.fn().mockResolvedValue(reply(401, { code, message: 'no' }))
      vi.stubGlobal('fetch', fetchMock)

      await expect(apiFetch('/admin/audit-log')).rejects.toBeInstanceOf(AuthRequiredError)
      expect(active.destroy).toHaveBeenCalled()
      expect(fetchMock).toHaveBeenCalledTimes(1)
    },
  )

  it('still refreshes and retries once on any other 401', async () => {
    getActiveSession.mockResolvedValue(session('mfa-proof'))
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(reply(401, { message: 'expired' }))
      .mockResolvedValueOnce(
        reply(200, {
          session: {
            accessToken: 'access-2',
            refreshToken: 'refresh-2',
            expiresAt: Date.now() + 600_000,
            user: { id: 'u1', email: 'a@spark.gr', role: 'platform_admin', emailVerified: true },
          },
        }),
      )
      .mockResolvedValueOnce(reply(200, { ok: true }))
    vi.stubGlobal('fetch', fetchMock)

    await expect(apiFetch('/auth/mfa')).resolves.toEqual({ ok: true })
    expect(String(fetchMock.mock.calls[1]![0])).toMatch(/\/auth\/refresh$/)
    expect(headersOf(fetchMock, 2).get('authorization')).toBe('Bearer access-2')
    expect(headersOf(fetchMock, 2).get('x-mfa-token')).toBe('mfa-proof')
  })

  it('surfaces a wrong code as an ApiError carrying its code, not as a lost session', async () => {
    getActiveSession.mockResolvedValue(session('mfa-proof'))
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(reply(403, { code: 'MFA_CODE_INVALID', message: 'no' })),
    )

    const error = await apiFetch('/auth/mfa/disable', { method: 'POST' }).catch((e) => e)

    expect(error).toBeInstanceOf(ApiError)
    expect((error as ApiError).code).toBe('MFA_CODE_INVALID')
  })
})
