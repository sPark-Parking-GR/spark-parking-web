import { describe, expect, it } from 'vitest'
import { ONBOARDING_PATH, onboardingRedirect, resolveWizardStep } from './onboarding-gate'

const base = {
  role: 'operator_admin',
  pathname: '/dashboard/facilities',
  onboardingKnown: true,
  completedAt: null,
} as const

describe('onboardingRedirect', () => {
  it('sends an owner with unfinished setup to the wizard', () => {
    expect(onboardingRedirect(base)).toBe(ONBOARDING_PATH)
    expect(onboardingRedirect({ ...base, pathname: '/dashboard' })).toBe(ONBOARDING_PATH)
  })

  it.each([
    '/dashboard/onboarding',
    '/dashboard/onboarding/x',
    '/dashboard/billing',
    '/dashboard/profile',
  ])('leaves %s reachable', (pathname) => {
    expect(onboardingRedirect({ ...base, pathname })).toBeNull()
  })

  it('does not treat a lookalike prefix as exempt', () => {
    expect(onboardingRedirect({ ...base, pathname: '/dashboard/billing-history' })).toBe(
      ONBOARDING_PATH,
    )
  })

  it('never redirects once setup is complete', () => {
    expect(onboardingRedirect({ ...base, completedAt: '2026-12-01T00:00:00.000Z' })).toBeNull()
  })

  it('never redirects staff or platform roles', () => {
    for (const role of ['operator_staff', 'platform_admin', 'super_admin'] as const) {
      expect(onboardingRedirect({ ...base, role })).toBeNull()
    }
  })

  it('does not redirect when the state or the path is unknown', () => {
    expect(onboardingRedirect({ ...base, onboardingKnown: false })).toBeNull()
    expect(onboardingRedirect({ ...base, pathname: null })).toBeNull()
  })
})

describe('resolveWizardStep', () => {
  const none = { business: false, facility: false, tariff: false }

  it('defaults to the first missing step', () => {
    expect(resolveWizardStep(undefined, none)).toBe('business')
    expect(resolveWizardStep(undefined, { ...none, business: true })).toBe('facility')
    expect(resolveWizardStep(undefined, { business: true, facility: true, tariff: false })).toBe(
      'tariff',
    )
    expect(resolveWizardStep(undefined, { business: true, facility: true, tariff: true })).toBe(
      'done',
    )
  })

  it('lets earlier steps be revisited but not jumped over', () => {
    const upToFacility = { business: true, facility: false, tariff: false }
    expect(resolveWizardStep('business', upToFacility)).toBe('business')
    expect(resolveWizardStep('tariff', upToFacility)).toBe('facility')
  })

  it('always allows finishing, which is how facility and tariff are skipped', () => {
    expect(resolveWizardStep('done', none)).toBe('done')
  })

  it('ignores unknown values', () => {
    expect(resolveWizardStep('nonsense', none)).toBe('business')
  })
})
