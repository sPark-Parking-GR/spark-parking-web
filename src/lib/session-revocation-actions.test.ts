import { beforeEach, describe, expect, it, vi } from 'vitest'

const apiFetch = vi.fn()
const clearAllSessions = vi.fn()

vi.mock('./api', () => {
  class ApiError extends Error {
    constructor(
      message: string,
      readonly status: number,
    ) {
      super(message)
    }
  }
  class AuthRequiredError extends Error {}
  return { apiFetch: (...args: unknown[]) => apiFetch(...args), ApiError, AuthRequiredError }
})
vi.mock('./session', () => ({
  clearAllSessions: () => clearAllSessions(),
  getActiveSession: vi.fn(),
  refreshSessionUser: vi.fn(),
}))
vi.mock('./lifecycle-api', () => ({ archiveResource: vi.fn(), restoreResource: vi.fn() }))
vi.mock('./password-reset-actions', () => ({ forgotPasswordAction: vi.fn() }))
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))
vi.mock('next/navigation', () => ({
  redirect: (to: string) => {
    throw new Error(`redirect:${to}`)
  },
}))

import { ApiError, AuthRequiredError } from './api'
import { revokeUserSessionsAction } from './identity-actions'
import { signOutEverywhereAction } from './profile-actions'

beforeEach(() => {
  apiFetch.mockReset().mockResolvedValue(undefined)
  clearAllSessions.mockReset().mockResolvedValue(undefined)
})

describe('revokeUserSessionsAction', () => {
  it('posts to the account named by the page, with the trimmed reason', async () => {
    await expect(revokeUserSessionsAction('u1', '  lost laptop ')).resolves.toEqual({ ok: true })

    expect(apiFetch).toHaveBeenCalledWith('/admin/users/u1/revoke-sessions', {
      method: 'POST',
      body: JSON.stringify({ reason: 'lost laptop' }),
    })
  })

  it.each([undefined, '', '   '])('sends no reason when none was given (%p)', async (reason) => {
    await revokeUserSessionsAction('u1', reason)
    expect(apiFetch.mock.calls[0]![1]).toMatchObject({ body: '{}' })
  })

  it('refuses a stub reason without calling the API', async () => {
    await expect(revokeUserSessionsAction('u1', 'no')).resolves.toEqual({
      ok: false,
      errorKey: 'errors.invalidReason',
    })
    expect(apiFetch).not.toHaveBeenCalled()
  })

  it('escapes the id so it cannot point the request at another route', async () => {
    await revokeUserSessionsAction('../role', undefined)
    expect(apiFetch.mock.calls[0]![0]).toBe('/admin/users/..%2Frole/revoke-sessions')
  })

  it.each([
    [403, 'errors.forbidden'],
    [404, 'errors.notFound'],
    [409, 'errors.conflict'],
  ])('maps a %i to %s', async (status, errorKey) => {
    apiFetch.mockRejectedValue(new ApiError('refused', status))
    await expect(revokeUserSessionsAction('u1')).resolves.toMatchObject({ ok: false, errorKey })
  })

  it('sends a caller whose own session has lapsed to sign in', async () => {
    apiFetch.mockRejectedValue(new AuthRequiredError())
    await expect(revokeUserSessionsAction('u1')).rejects.toThrow('redirect:/login')
  })
})

describe('signOutEverywhereAction', () => {
  it('revokes, clears every local session cookie and sends the person to sign in', async () => {
    await expect(signOutEverywhereAction()).rejects.toThrow('redirect:/login')

    expect(apiFetch).toHaveBeenCalledWith('/auth/revoke-sessions', { method: 'POST' })
    expect(clearAllSessions).toHaveBeenCalledOnce()
  })

  it('still signs out locally when the API no longer accepts the session', async () => {
    apiFetch.mockRejectedValue(new AuthRequiredError())

    await expect(signOutEverywhereAction()).rejects.toThrow('redirect:/login')
    expect(clearAllSessions).toHaveBeenCalledOnce()
  })

  it('keeps the session and reports a refusal it can explain', async () => {
    apiFetch.mockRejectedValue(new ApiError('slow down', 429))

    await expect(signOutEverywhereAction()).resolves.toEqual({
      ok: false,
      errorKey: 'errors.rateLimited',
    })
    expect(clearAllSessions).not.toHaveBeenCalled()
  })

  it('keeps the session when the revocation did not happen', async () => {
    apiFetch.mockRejectedValue(new ApiError('boom', 500))

    await expect(signOutEverywhereAction()).resolves.toEqual({
      ok: false,
      errorKey: 'errors.genericError',
    })
    expect(clearAllSessions).not.toHaveBeenCalled()
  })
})
