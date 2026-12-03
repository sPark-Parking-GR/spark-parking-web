import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const establishSessions = vi.hoisted(() => vi.fn())
const savePendingMfa = vi.hoisted(() => vi.fn())

vi.mock('./session', () => ({ establishSessions }))
vi.mock('./mfa-pending', () => ({ savePendingMfa, TWO_STEP_SETUP_PATH: '/login/two-step' }))
vi.mock('./api', () => ({ apiFetch: vi.fn(), ApiError: Error, AuthRequiredError: Error }))
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))
vi.mock('next/navigation', () => ({ redirect: vi.fn() }))

import { acceptAdminInviteAction } from './admin-invite-actions'

const INPUT = {
  password: 'A-very-strong-passphrase-42',
  legal: { legalAccepted: true, termsVersion: '1.0', privacyVersion: '1.0' },
}

function respond(body: unknown) {
  return vi.fn().mockResolvedValue(
    new Response(JSON.stringify(body), {
      status: 201,
      headers: { 'Content-Type': 'application/json' },
    }),
  )
}

beforeEach(() => {
  establishSessions.mockReset()
  savePendingMfa.mockReset().mockResolvedValue(undefined)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('acceptAdminInviteAction with a second factor required', () => {
  it('sends the new administrator to set up an authenticator, with no session yet', async () => {
    vi.stubGlobal(
      'fetch',
      respond({
        mfa: {
          purpose: 'enrollment',
          challengeToken: 'challenge-token',
          expiresAt: '2026-12-02T10:15:00.000Z',
        },
      }),
    )

    const result = await acceptAdminInviteAction('invite-token', INPUT)

    expect(result).toEqual({ ok: true, redirectTo: '/login/two-step' })
    expect(savePendingMfa).toHaveBeenCalledWith({
      challengeToken: 'challenge-token',
      purpose: 'enrollment',
      expiresAt: Date.parse('2026-12-02T10:15:00.000Z'),
      remember: false,
      from: '/dashboard',
    })
    expect(establishSessions).not.toHaveBeenCalled()
  })

  it('still signs the new administrator straight in when no factor is due', async () => {
    vi.stubGlobal(
      'fetch',
      respond({
        session: {
          accessToken: 'a',
          refreshToken: 'r',
          expiresAt: 1,
          user: { id: 'u1', email: 'x@spark.gr', role: 'platform_admin', emailVerified: true },
        },
      }),
    )

    await expect(acceptAdminInviteAction('invite-token', INPUT)).resolves.toEqual({
      ok: true,
      redirectTo: '/dashboard',
    })
    expect(savePendingMfa).not.toHaveBeenCalled()
    expect(establishSessions).toHaveBeenCalled()
  })
})
