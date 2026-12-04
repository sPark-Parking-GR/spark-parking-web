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
import { markAlertReadAction, markAllAlertsReadAction } from './insights-actions'

const sessionAs = (role: string | null) =>
  getActiveSession.mockResolvedValue(role === null ? {} : { user: { id: 'u1', role } })

beforeEach(() => {
  apiFetch.mockReset().mockResolvedValue(undefined)
  getActiveSession.mockReset()
  revalidatePath.mockReset()
})

describe('markAlertReadAction', () => {
  it.each(['operator_admin', 'operator_staff'])(
    'lets %s mark an alert read and refreshes',
    async (role) => {
      sessionAs(role)
      expect(await markAlertReadAction('a1')).toEqual({ ok: true })
      expect(apiFetch).toHaveBeenCalledWith('/operator-insights/alerts/a1/read', { method: 'POST' })
      expect(revalidatePath).toHaveBeenCalledWith('/dashboard', 'layout')
    },
  )

  it.each(['platform_admin', 'user', null])('refuses %s without calling the API', async (role) => {
    sessionAs(role)
    expect(await markAlertReadAction('a1')).toEqual({ ok: false, errorKey: 'errors.forbidden' })
    expect(apiFetch).not.toHaveBeenCalled()
  })

  it('treats a blank id as not found', async () => {
    sessionAs('operator_admin')
    expect(await markAlertReadAction(' ')).toEqual({ ok: false, errorKey: 'errors.notFound' })
  })

  it('maps API refusals and does not refresh on failure', async () => {
    sessionAs('operator_admin')
    apiFetch.mockRejectedValueOnce(new ApiError('gone', 404))
    expect(await markAlertReadAction('a1')).toEqual({ ok: false, errorKey: 'errors.notFound' })
    apiFetch.mockRejectedValueOnce(new ApiError('slow down', 429))
    expect(await markAlertReadAction('a1')).toEqual({ ok: false, errorKey: 'errors.rateLimited' })
    apiFetch.mockRejectedValueOnce(new Error('boom'))
    expect(await markAlertReadAction('a1')).toEqual({ ok: false, errorKey: 'errors.genericError' })
    expect(revalidatePath).not.toHaveBeenCalled()
  })

  it('sends a lapsed session to sign in', async () => {
    sessionAs('operator_admin')
    apiFetch.mockRejectedValueOnce(new AuthRequiredError())
    await expect(markAlertReadAction('a1')).rejects.toThrow('redirect:/login')
  })
})

describe('markAllAlertsReadAction', () => {
  it('marks everything read for an operator', async () => {
    sessionAs('operator_staff')
    expect(await markAllAlertsReadAction()).toEqual({ ok: true })
    expect(apiFetch).toHaveBeenCalledWith('/operator-insights/alerts/read-all', { method: 'POST' })
  })

  it('refuses the platform tier', async () => {
    sessionAs('super_admin')
    expect(await markAllAlertsReadAction()).toEqual({ ok: false, errorKey: 'errors.forbidden' })
  })
})
