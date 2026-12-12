import { beforeEach, describe, expect, it, vi } from 'vitest'

const apiFetch = vi.fn()
const getActiveSession = vi.fn()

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
vi.mock('./session', () => ({ getActiveSession: () => getActiveSession() }))
vi.mock('next/navigation', () => ({
  redirect: (to: string) => {
    throw new Error(`redirect:${to}`)
  },
}))

import { REVIEW_MODERATION_REASON_MAX_LENGTH } from '@spark/types'
import { ApiError, AuthRequiredError } from './api'
import { deleteReplyAction, replyToReviewAction, setReviewStatusAction } from './ratings-actions'

function sessionAs(role: string | null) {
  getActiveSession.mockResolvedValue(role === null ? {} : { user: { id: 'u1', role } })
}

beforeEach(() => {
  apiFetch.mockReset().mockResolvedValue({})
  getActiveSession.mockReset()
})

describe('replyToReviewAction', () => {
  it.each(['operator_staff', 'platform_admin', 'user'])(
    'refuses %s without calling the API',
    async (role) => {
      sessionAs(role)
      expect(await replyToReviewAction('r1', 'Thanks')).toEqual({
        ok: false,
        errorKey: 'errors.forbidden',
      })
      expect(apiFetch).not.toHaveBeenCalled()
    },
  )

  it('lets an operator administrator reply', async () => {
    sessionAs('operator_admin')
    expect(await replyToReviewAction('r1', ' Thanks ')).toEqual({ ok: true })
    expect(apiFetch).toHaveBeenCalledWith('/operator/ratings/reviews/r1/reply', {
      method: 'PUT',
      body: JSON.stringify({ body: 'Thanks' }),
    })
  })

  it('rejects a blank reply without calling the API', async () => {
    sessionAs('operator_admin')
    expect(await replyToReviewAction('r1', '   ')).toEqual({
      ok: false,
      errorKey: 'errors.invalidData',
    })
    expect(apiFetch).not.toHaveBeenCalled()
  })

  it('turns a plan refusal into the upsell, whatever its status', async () => {
    sessionAs('operator_admin')
    apiFetch.mockRejectedValue(new ApiError('no', 403, undefined, 'SUBSCRIPTION_FEATURE_REQUIRED'))
    expect(await replyToReviewAction('r1', 'Thanks')).toEqual({
      ok: false,
      errorKey: 'errors.featureRequired',
    })
  })

  it('points an expired trial at the plan picker', async () => {
    sessionAs('operator_admin')
    apiFetch.mockRejectedValue(new ApiError('no', 403, undefined, 'TRIAL_EXPIRED'))
    expect(await replyToReviewAction('r1', 'Thanks')).toEqual({
      ok: false,
      errorKey: 'errors.trialExpired',
    })
  })

  it.each([
    [400, 'errors.invalidData'],
    [403, 'errors.forbidden'],
    [404, 'errors.notFound'],
    [429, 'errors.rateLimited'],
    [500, 'errors.genericError'],
  ])('maps API status %i to %s', async (status, errorKey) => {
    sessionAs('operator_admin')
    apiFetch.mockRejectedValue(new ApiError('no', status))
    expect(await replyToReviewAction('r1', 'Thanks')).toEqual({ ok: false, errorKey })
  })

  it('sends an expired session to the login page', async () => {
    sessionAs('operator_admin')
    apiFetch.mockRejectedValue(new AuthRequiredError())
    await expect(replyToReviewAction('r1', 'Thanks')).rejects.toThrow('redirect:/login')
  })
})

describe('deleteReplyAction', () => {
  it('refuses staff and deletes for an administrator', async () => {
    sessionAs('operator_staff')
    expect((await deleteReplyAction('r1')).ok).toBe(false)
    expect(apiFetch).not.toHaveBeenCalled()

    sessionAs('operator_admin')
    expect(await deleteReplyAction('r1')).toEqual({ ok: true })
    expect(apiFetch).toHaveBeenCalledWith('/operator/ratings/reviews/r1/reply', {
      method: 'DELETE',
    })
  })
})

describe('setReviewStatusAction', () => {
  it.each(['operator_admin', 'operator_staff', 'user'])('refuses %s', async (role) => {
    sessionAs(role)
    expect(await setReviewStatusAction('r1', 'HIDDEN')).toEqual({
      ok: false,
      errorKey: 'errors.forbidden',
    })
    expect(apiFetch).not.toHaveBeenCalled()
  })

  it('refuses a request with no session', async () => {
    sessionAs(null)
    expect((await setReviewStatusAction('r1', 'HIDDEN')).ok).toBe(false)
    expect(apiFetch).not.toHaveBeenCalled()
  })

  it.each(['platform_admin', 'super_admin'])('lets %s hide and restore', async (role) => {
    sessionAs(role)
    expect(await setReviewStatusAction('r1', 'HIDDEN', ' Spam ')).toEqual({ ok: true })
    expect(apiFetch).toHaveBeenLastCalledWith('/admin/reviews/r1', {
      method: 'PATCH',
      body: JSON.stringify({ status: 'HIDDEN', reason: 'Spam' }),
    })
    expect(await setReviewStatusAction('r1', 'PUBLISHED')).toEqual({ ok: true })
    expect(apiFetch).toHaveBeenLastCalledWith('/admin/reviews/r1', {
      method: 'PATCH',
      body: JSON.stringify({ status: 'PUBLISHED' }),
    })
  })

  it.each([undefined, '', '  ', 'ab', 'x'.repeat(REVIEW_MODERATION_REASON_MAX_LENGTH + 1)])(
    'will not hide with the reason %j, and does not call the API',
    async (reason) => {
      sessionAs('platform_admin')
      expect(await setReviewStatusAction('r1', 'HIDDEN', reason)).toEqual({
        ok: false,
        errorKey: 'errors.invalidReason',
      })
      expect(apiFetch).not.toHaveBeenCalled()
    },
  )

  it('accepts a reason of exactly the maximum length', async () => {
    sessionAs('platform_admin')
    const reason = 'x'.repeat(REVIEW_MODERATION_REASON_MAX_LENGTH)
    expect(await setReviewStatusAction('r1', 'HIDDEN', reason)).toEqual({ ok: true })
  })

  it('drops a reason sent with a restore', async () => {
    sessionAs('platform_admin')
    await setReviewStatusAction('r1', 'PUBLISHED', 'left over')
    expect(apiFetch).toHaveBeenCalledWith('/admin/reviews/r1', {
      method: 'PATCH',
      body: JSON.stringify({ status: 'PUBLISHED' }),
    })
  })

  it('maps an API 400 on a hide to the reason field error', async () => {
    sessionAs('platform_admin')
    apiFetch.mockRejectedValue(new ApiError('bad', 400))
    expect(await setReviewStatusAction('r1', 'HIDDEN', 'Spam')).toEqual({
      ok: false,
      errorKey: 'errors.invalidReason',
    })
  })

  it('rejects an unknown status', async () => {
    sessionAs('platform_admin')
    expect(await setReviewStatusAction('r1', 'DELETED')).toEqual({
      ok: false,
      errorKey: 'errors.invalidData',
    })
  })
})
