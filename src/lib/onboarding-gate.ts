import type { UserRole } from '@spark/types'

export const PATHNAME_HEADER = 'x-spark-pathname'

export const ONBOARDING_PATH = '/dashboard/onboarding'

const EXEMPT_PREFIXES = [ONBOARDING_PATH, '/dashboard/billing', '/dashboard/profile']

function isUnder(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`)
}

/**
 * Where an operator owner with unfinished setup is sent, or null to let the page render.
 * Billing and profile stay reachable so a person can pick a plan or sign out of a half-set-up
 * account; staff are never held up by a setup they cannot perform. An unknown pathname or an
 * unknown onboarding state never redirects, since a wrong redirect traps people in a loop.
 */
export function onboardingRedirect(input: {
  role: UserRole
  pathname: string | null
  onboardingKnown: boolean
  completedAt: string | null
}): string | null {
  if (input.role !== 'operator_admin') return null
  if (!input.onboardingKnown || input.completedAt !== null) return null
  if (input.pathname === null) return null
  if (EXEMPT_PREFIXES.some((prefix) => isUnder(input.pathname as string, prefix))) return null
  return ONBOARDING_PATH
}

export const WIZARD_STEPS = ['business', 'facility', 'tariff', 'done'] as const

export type WizardStep = (typeof WIZARD_STEPS)[number]

/**
 * The step to show. The default is the first one still missing; an explicit step is honoured
 * for any step up to that one (to review earlier work) and for `done`, which is how facility
 * and tariff are skipped. Business details cannot be jumped over.
 */
export function resolveWizardStep(
  requested: string | undefined,
  steps: { business: boolean; facility: boolean; tariff: boolean },
): WizardStep {
  const firstMissing: WizardStep = !steps.business
    ? 'business'
    : !steps.facility
      ? 'facility'
      : !steps.tariff
        ? 'tariff'
        : 'done'
  const asked = WIZARD_STEPS.find((step) => step === requested)
  if (!asked) return firstMissing
  if (asked === 'done') return asked
  return WIZARD_STEPS.indexOf(asked) <= WIZARD_STEPS.indexOf(firstMissing) ? asked : firstMissing
}
