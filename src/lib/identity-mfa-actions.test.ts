import { beforeEach, describe, expect, it, vi } from 'vitest'

const apiFetch = vi.fn()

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
vi.mock('./lifecycle-api', () => ({ archiveResource: vi.fn(), restoreResource: vi.fn() }))
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))
vi.mock('next/navigation', () => ({
  redirect: (to: string) => {
    throw new Error(`redirect:${to}`)
  },
}))

import { ApiError } from './api'
import { resetUserMfaAction } from './identity-actions'

beforeEach(() => {
  apiFetch.mockReset().mockResolvedValue(undefined)
})

describe('resetUserMfaAction', () => {
  it('posts to the account named by the page, with the trimmed reason', async () => {
    await expect(resetUserMfaAction('u1', '  lost phone ')).resolves.toEqual({ ok: true })

    expect(apiFetch).toHaveBeenCalledWith('/admin/users/u1/mfa/reset', {
      method: 'POST',
      body: JSON.stringify({ reason: 'lost phone' }),
    })
  })

  it('escapes the id so it cannot point the request at another route', async () => {
    await resetUserMfaAction('../role')
    expect(apiFetch.mock.calls[0]![0]).toBe('/admin/users/..%2Frole/mfa/reset')
  })

  it('refuses a stub reason without calling the API', async () => {
    await expect(resetUserMfaAction('u1', 'no')).resolves.toEqual({
      ok: false,
      errorKey: 'errors.invalidReason',
    })
    expect(apiFetch).not.toHaveBeenCalled()
  })

  it.each([
    [403, 'errors.forbidden'],
    [404, 'errors.notFound'],
    [409, 'errors.conflict'],
  ])('maps a %i to %s', async (status, errorKey) => {
    apiFetch.mockRejectedValue(new ApiError('refused', status))
    await expect(resetUserMfaAction('u1')).resolves.toMatchObject({ ok: false, errorKey })
  })
})
