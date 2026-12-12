import type { OperatorPlanUsage, OperatorUsage, SubscriptionFeature } from '@spark/types'
import { loadPlanUsage } from './plan-usage-api'

export type Quota = keyof OperatorUsage

export type QuotaGate =
  | { state: 'open' }
  | { state: 'limit'; limit: number; used: number }
  | { state: 'trial_expired' }
  | { state: 'feature_missing'; feature: SubscriptionFeature }
  | { state: 'unknown' }

const LIMIT_FOR = {
  facilities: 'maxFacilities',
  tariffPlans: 'maxTariffPlans',
  staffSeats: 'maxStaffSeats',
} as const

// Staff seats are sold as a feature AND a count; the API refuses an invite for either, and the
// two need opposite remedies, so the page has to be able to tell them apart.
const FEATURE_FOR: Partial<Record<Quota, SubscriptionFeature>> = {
  staffSeats: 'team.management',
}

export function evaluateQuota(usage: OperatorPlanUsage | null, quota: Quota): QuotaGate {
  if (!usage) return { state: 'unknown' }
  if (usage.source === 'trial_expired') return { state: 'trial_expired' }

  const feature = FEATURE_FOR[quota]
  if (feature && !usage.entitlements.features.includes(feature)) {
    return { state: 'feature_missing', feature }
  }

  const limit = usage.entitlements[LIMIT_FOR[quota]]
  if (limit === null) return { state: 'open' }
  const used = usage.usage[quota]
  return used < limit ? { state: 'open' } : { state: 'limit', limit, used }
}

export async function loadQuotaGate(quota: Quota): Promise<QuotaGate> {
  return evaluateQuota(await loadPlanUsage(), quota)
}

/**
 * Whether to offer the create action for a quota'd resource. An unreachable plan-usage answer
 * leaves the action enabled with no banner: the entitlement check inside the write is the
 * actual limit, and a blip should cost a refusal at submit rather than a button nobody can press.
 */
export async function hasHeadroomFor(quota: Quota): Promise<boolean> {
  const gate = await loadQuotaGate(quota)
  return gate.state === 'open' || gate.state === 'unknown'
}
