import { beforeEach, describe, expect, it, vi } from 'vitest'

const apiFetch = vi.fn()
const getActiveSession = vi.fn()
const revalidatePath = vi.fn()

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
vi.mock('./session', () => ({ getActiveSession: () => getActiveSession() }))
vi.mock('next/cache', () => ({ revalidatePath: (...args: unknown[]) => revalidatePath(...args) }))
vi.mock('next/navigation', () => ({
  redirect: (to: string) => {
    throw new Error(`redirect:${to}`)
  },
}))

import { ApiError, AuthRequiredError } from './api'
import { setFacilityReportStatusAction } from './facility-report-actions'

const updated = {
  id: 'r1',
  facilityId: 'f1',
  facilityName: 'Central Lot',
  reporterId: 'u1',
  reason: 'paid',
  note: null,
  status: 'REVIEWED',
  reviewedAt: '2026-12-02T10:00:00.000Z',
  reviewedBy: 'a1',
  createdAt: '2026-12-01T10:00:00.000Z',
}

function sessionAs(role: string | null) {
  getActiveSession.mockResolvedValue(
    role === null ? {} : { accessToken: 'tok', user: { id: 'a1', role } },
  )
}

beforeEach(() => {
  apiFetch.mockReset().mockResolvedValue(updated)
  getActiveSession.mockReset()
  revalidatePath.mockReset()
})

describe('setFacilityReportStatusAction', () => {
  it.each(['operator_admin', 'operator_staff', 'user'])(
    'refuses %s without calling the API',
    async (role) => {
      sessionAs(role)
      expect(await setFacilityReportStatusAction('r1', 'REVIEWED')).toEqual({
        ok: false,
        errorKey: 'errors.forbidden',
      })
      expect(apiFetch).not.toHaveBeenCalled()
    },
  )

  it('refuses a request with no session', async () => {
    sessionAs(null)
    expect((await setFacilityReportStatusAction('r1', 'REVIEWED')).ok).toBe(false)
    expect(apiFetch).not.toHaveBeenCalled()
  })

  it.each(['platform_admin', 'super_admin'])('lets %s review a report', async (role) => {
    sessionAs(role)
    expect(await setFacilityReportStatusAction('r1', 'REVIEWED')).toEqual({ ok: true })
    expect(apiFetch).toHaveBeenCalledWith('/admin/facility-reports/r1', {
      method: 'PATCH',
      body: JSON.stringify({ status: 'REVIEWED' }),
    })
    expect(revalidatePath).toHaveBeenCalledWith('/admin/reports')
  })

  it('rejects a status that is not a review outcome', async () => {
    sessionAs('platform_admin')
    expect(await setFacilityReportStatusAction('r1', 'OPEN')).toEqual({
      ok: false,
      errorKey: 'errors.genericError',
    })
    expect(apiFetch).not.toHaveBeenCalled()
  })

  it.each([
    [403, 'errors.forbidden'],
    [404, 'errors.notFound'],
    [429, 'errors.rateLimited'],
    [500, 'errors.genericError'],
  ])('maps API status %i to %s', async (status, errorKey) => {
    sessionAs('platform_admin')
    apiFetch.mockRejectedValue(new ApiError('nope', status))
    expect(await setFacilityReportStatusAction('r1', 'DISMISSED')).toEqual({ ok: false, errorKey })
    expect(revalidatePath).not.toHaveBeenCalled()
  })

  it('sends an expired session to the login page', async () => {
    sessionAs('platform_admin')
    apiFetch.mockRejectedValue(new AuthRequiredError())
    await expect(setFacilityReportStatusAction('r1', 'DISMISSED')).rejects.toThrow(
      'redirect:/login',
    )
  })
})
