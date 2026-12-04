import { beforeEach, describe, expect, it, vi } from 'vitest'

const updateOperatorProfile = vi.fn()
const completeOnboarding = vi.fn()

vi.mock('./api', () => {
  class ApiError extends Error {
    constructor(
      message: string,
      readonly status: number,
      readonly errors?: unknown,
      readonly code?: string,
      readonly field?: string,
    ) {
      super(message)
    }
  }
  class AuthRequiredError extends Error {}
  return { ApiError, AuthRequiredError }
})
vi.mock('./onboarding-api', () => ({
  updateOperatorProfile: (...args: unknown[]) => updateOperatorProfile(...args),
  completeOnboarding: (...args: unknown[]) => completeOnboarding(...args),
}))
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))
vi.mock('next/navigation', () => ({
  redirect: (to: string) => {
    throw new Error(`redirect:${to}`)
  },
}))

import { ApiError } from './api'
import { completeOnboardingAction, saveBusinessProfileAction } from './onboarding-actions'

function form(values: Record<string, string>) {
  const data = new FormData()
  for (const [key, value] of Object.entries(values)) data.set(key, value)
  return data
}

const filled = {
  legalName: 'Acme Parking IKE',
  taxId: 'EL123456789',
  phone: '+30 210 1234567',
  website: '',
  billingAddress: '',
}

beforeEach(() => {
  updateOperatorProfile.mockReset().mockResolvedValue({})
  completeOnboarding.mockReset().mockResolvedValue({})
})

describe('saveBusinessProfileAction', () => {
  it('returns per-field errors without calling the API', async () => {
    const result = await saveBusinessProfileAction(null, form({ ...filled, taxId: '!' }))
    expect(result).toMatchObject({ ok: false, fieldErrors: { taxId: 'taxIdInvalid' } })
    expect(updateOperatorProfile).not.toHaveBeenCalled()
  })

  it('maps TAX_ID_TAKEN to an error on the tax id field', async () => {
    updateOperatorProfile.mockRejectedValue(new ApiError('taken', 409, undefined, 'TAX_ID_TAKEN'))
    const result = await saveBusinessProfileAction(null, form(filled))
    expect(result).toEqual({
      ok: false,
      errorKey: 'taxIdTaken',
      fieldErrors: { taxId: 'taxIdTaken' },
    })
  })

  it.each(['legalName', 'taxId'])('maps IDENTITY_LOCKED on %s to that field', async (field) => {
    updateOperatorProfile.mockRejectedValue(
      new ApiError('locked', 409, undefined, 'IDENTITY_LOCKED', field),
    )
    const result = await saveBusinessProfileAction(null, form(filled))
    expect(result).toEqual({
      ok: false,
      errorKey: 'identityLocked',
      fieldErrors: { [field]: 'identityLocked' },
    })
  })

  it('does not send identity fields the form reports as locked', async () => {
    await expect(
      saveBusinessProfileAction(null, form({ ...filled, lockedFields: 'legalName,taxId' })),
    ).rejects.toThrow('redirect:/dashboard/onboarding')
    const sent = updateOperatorProfile.mock.calls[0]?.[0] as Record<string, unknown>
    expect(sent).not.toHaveProperty('legalName')
    expect(sent).not.toHaveProperty('taxId')
    expect(sent).toHaveProperty('phone', '+30 210 1234567')
  })

  it('sends the normalised values and continues the wizard on success', async () => {
    await expect(saveBusinessProfileAction(null, form(filled))).rejects.toThrow(
      'redirect:/dashboard/onboarding',
    )
    expect(updateOperatorProfile).toHaveBeenCalledWith(
      expect.objectContaining({ legalName: 'Acme Parking IKE', taxId: 'EL123456789' }),
    )
  })

  it('reports an unexpected failure generically', async () => {
    updateOperatorProfile.mockRejectedValue(new Error('boom'))
    expect(await saveBusinessProfileAction(null, form(filled))).toEqual({
      ok: false,
      errorKey: 'genericError',
    })
  })
})

describe('completeOnboardingAction', () => {
  it('finishes and goes to the dashboard', async () => {
    await expect(completeOnboardingAction()).rejects.toThrow('redirect:/dashboard')
    expect(completeOnboarding).toHaveBeenCalled()
  })

  it('returns to the last step with an error when the API refuses', async () => {
    completeOnboarding.mockRejectedValue(new Error('down'))
    await expect(completeOnboardingAction()).rejects.toThrow(
      'redirect:/dashboard/onboarding?step=done&error=1',
    )
  })
})
