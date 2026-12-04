import type { OperatorVerificationStatus } from '@spark/types'

export type BusinessStatus = 'suspended' | 'pending_verification' | 'unpublished' | 'live'

/**
 * What a person should read about their business: awaiting review beats everything else
 * (nothing can go public until then), and "live" needs the facility both active and published,
 * the same condition riders see it under.
 */
export function businessStatus(
  operatorStatus: OperatorVerificationStatus,
  facility: { isActive: boolean; isPublished: boolean } | null,
): BusinessStatus {
  if (operatorStatus === 'SUSPENDED') return 'suspended'
  if (operatorStatus === 'PENDING') return 'pending_verification'
  return facility && facility.isActive && facility.isPublished ? 'live' : 'unpublished'
}

export type NextSetupStep = 'business' | 'facility' | 'tariff' | null

export function nextSetupStep(steps: {
  business: boolean
  facility: boolean
  tariff: boolean
}): NextSetupStep {
  if (!steps.business) return 'business'
  if (!steps.facility) return 'facility'
  if (!steps.tariff) return 'tariff'
  return null
}
