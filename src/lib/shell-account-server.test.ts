import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { AuthUser } from '@spark/types'

const apiFetch = vi.fn()
vi.mock('@/lib/api', () => {
  class ApiError extends Error {
    constructor(
      message: string,
      readonly status: number,
    ) {
      super(message)
    }
  }
  class AuthRequiredError extends Error {}
  return { ApiError, AuthRequiredError, apiFetch: (...args: unknown[]) => apiFetch(...args) }
})
vi.mock('next-intl/server', () => ({ getTranslations: vi.fn() }))

import { ApiError, AuthRequiredError } from '@/lib/api'
import { currentDisplayName } from './shell-account-server'

const user: AuthUser = {
  id: 'u1',
  email: 'a@b.com',
  role: 'platform_admin',
  emailVerified: true,
  displayName: 'Stale Name',
}

describe('currentDisplayName', () => {
  beforeEach(() => {
    apiFetch.mockReset()
  })

  it('prefers the live name over the cookie snapshot', async () => {
    apiFetch.mockResolvedValue({ displayName: 'Real Person' })
    expect(await currentDisplayName(user)).toBe('Real Person')
    expect(apiFetch).toHaveBeenCalledWith('/auth/me')
  })

  it('returns undefined when the account has no name, ignoring a stale cookie name', async () => {
    apiFetch.mockResolvedValue({})
    expect(await currentDisplayName(user)).toBeUndefined()
  })

  it.each([
    ['an API error', () => new ApiError('down', 503)],
    ['a lapsed session', () => new AuthRequiredError()],
  ])('falls back to the cookie snapshot on %s', async (_label, make) => {
    apiFetch.mockImplementation(async () => {
      throw make()
    })
    expect(await currentDisplayName(user)).toBe('Stale Name')
  })

  it('does not hide programming errors', async () => {
    apiFetch.mockImplementation(async () => {
      throw new TypeError('bug')
    })
    await expect(currentDisplayName(user)).rejects.toThrow('bug')
  })
})
