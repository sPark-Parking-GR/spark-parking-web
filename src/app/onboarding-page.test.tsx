// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react'
import { createTranslator } from 'next-intl'
import { afterEach, describe, expect, it, vi } from 'vitest'
import en from '../../messages/en.json'

const captured = vi.hoisted(() => ({ plan: null as { name: string; rates: unknown[] } | null }))

vi.mock('next-intl/server', () => ({
  getTranslations: async (namespace: string) =>
    createTranslator({ locale: 'en', messages: en, namespace: namespace as 'setup' }),
}))
vi.mock('next/navigation', () => ({
  redirect: (to: string) => {
    throw new Error(`redirect:${to}`)
  },
}))
vi.mock('next/link', () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}))
vi.mock('@/lib/dal', () => ({
  requireSession: async () => ({ user: { role: 'operator_admin', id: 'u1' } }),
}))
vi.mock('@/lib/onboarding-api', () => ({
  getOnboarding: async () => ({
    completedAt: null,
    steps: { business: true, facility: true, tariff: false },
    facilityId: 'f1',
    profile: {},
    operatorStatus: 'ACTIVE',
  }),
}))
vi.mock('@/lib/plan-usage-api', () => ({ loadPlanUsage: async () => null }))
vi.mock('@/lib/tariff-api', () => ({ listTariffPlans: async () => ({ items: [] }) }))
vi.mock('@/lib/api', () => ({
  ApiError: class extends Error {},
  AuthRequiredError: class extends Error {},
  getFacilityForEdit: async () => ({ id: 'f1', name: 'Garage', address: 'Main St' }),
}))
vi.mock('@/components/TariffEditor', () => ({
  TariffEditor: ({ plan }: { plan: { name: string; rates: unknown[] } }) => {
    captured.plan = plan
    return null
  },
}))
vi.mock('@/components/FacilityForm', () => ({ FacilityForm: () => null }))
vi.mock('@/components/TrialExpiredGate', () => ({ TrialExpiredGate: () => null }))
vi.mock('@/components/PageHeader', () => ({ PageHeader: () => null }))
vi.mock('@/components/onboarding/BusinessDetailsForm', () => ({ BusinessDetailsForm: () => null }))
vi.mock('@/components/onboarding/OnboardingDone', () => ({ OnboardingDone: () => null }))
vi.mock('@/components/onboarding/WizardStepper', () => ({ WizardStepper: () => null }))

import OnboardingPage from './(dashboard)/dashboard/onboarding/page'

afterEach(cleanup)

describe('onboarding pricing step', () => {
  it('prefills the first tariff with a name and the hourly default', async () => {
    render(await OnboardingPage({ searchParams: Promise.resolve({ step: 'tariff' }) }))
    expect(captured.plan?.name).toBe('Standard')
    expect(captured.plan?.rates).toEqual([expect.objectContaining({ priceCents: 100 })])
  })
})
