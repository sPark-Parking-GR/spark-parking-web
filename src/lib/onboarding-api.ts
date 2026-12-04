import { cache } from 'react'
import type { OperatorOnboardingView } from '@spark/types'
import { apiFetch } from './api'

export interface OperatorProfileInput {
  name?: string
  legalName?: string
  taxId?: string
  phone?: string
  website?: string
  billingAddress?: string
}

export const getOnboarding = cache((): Promise<OperatorOnboardingView> =>
  apiFetch<OperatorOnboardingView>('/operators/me/onboarding'),
)

export async function loadOnboarding(): Promise<OperatorOnboardingView | null> {
  try {
    return await getOnboarding()
  } catch {
    return null
  }
}

export function updateOperatorProfile(
  input: OperatorProfileInput,
): Promise<OperatorOnboardingView> {
  return apiFetch<OperatorOnboardingView>('/operators/me/profile', {
    method: 'PATCH',
    body: JSON.stringify(input),
  })
}

export function completeOnboarding(): Promise<OperatorOnboardingView> {
  return apiFetch<OperatorOnboardingView>('/operators/me/onboarding/complete', {
    method: 'POST',
  })
}
