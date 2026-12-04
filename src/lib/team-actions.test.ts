import { beforeEach, describe, expect, it, vi } from 'vitest'

const apiFetch = vi.fn()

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
  return { apiFetch: (...args: unknown[]) => apiFetch(...args), ApiError, AuthRequiredError }
})
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))
vi.mock('next/navigation', () => ({
  redirect: (to: string) => {
    throw new Error(`redirect:${to}`)
  },
}))

import { ApiError } from './api'
import { inviteMemberAction } from './team-actions'

function invite() {
  const data = new FormData()
  data.set('email', 'staff@example.com')
  data.set('role', 'STAFF')
  return inviteMemberAction({ ok: true, delivered: true }, data)
}

beforeEach(() => {
  apiFetch.mockReset()
})

describe('inviteMemberAction plan refusals', () => {
  it('reports a plan without team management as a feature, not a seat limit', async () => {
    apiFetch.mockRejectedValue(
      new ApiError('no team', 403, undefined, 'SUBSCRIPTION_FEATURE_REQUIRED'),
    )
    expect(await invite()).toMatchObject({ ok: false, errorKey: 'errors.featureRequired' })
  })

  it('reports a full seat count as a seat limit', async () => {
    apiFetch.mockRejectedValue(new ApiError('full', 409, undefined, 'ENTITLEMENT_LIMIT_EXCEEDED'))
    expect(await invite()).toMatchObject({ ok: false, errorKey: 'errors.seatLimitReached' })
  })

  it('reports an expired trial as its own refusal', async () => {
    apiFetch.mockRejectedValue(new ApiError('over', 409, undefined, 'TRIAL_EXPIRED'))
    expect(await invite()).toMatchObject({ ok: false, errorKey: 'errors.trialExpired' })
  })

  it('does not offer an upgrade for a taken address', async () => {
    apiFetch.mockRejectedValue(new ApiError('taken', 409, undefined, 'EMAIL_TAKEN'))
    expect(await invite()).toMatchObject({ ok: false, errorKey: 'errors.conflict' })
  })
})
