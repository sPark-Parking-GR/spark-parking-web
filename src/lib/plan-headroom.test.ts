import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Entitlements, OperatorPlanUsage } from '@spark/types'

const loadPlanUsage = vi.fn()
vi.mock('./plan-usage-api', () => ({ loadPlanUsage: () => loadPlanUsage() }))

import { evaluateQuota, hasHeadroomFor, loadQuotaGate } from './plan-headroom'
import { ALL_ANALYTICS_SECTIONS } from '@spark/types'

function usage(
  entitlements: Partial<Entitlements>,
  used: Partial<OperatorPlanUsage['usage']> = {},
  patch: Partial<OperatorPlanUsage> = {},
): OperatorPlanUsage {
  return {
    operatorId: 'op1',
    planCode: 'basic',
    planName: 'Basic',
    status: 'ACTIVE',
    source: 'subscription',
    entitlements: {
      maxFacilities: 1,
      maxTariffPlans: 1,
      maxStaffSeats: 0,
      features: [],
      commissionBps: 0,
      analytics: ALL_ANALYTICS_SECTIONS,
      ...entitlements,
    },
    usage: { facilities: 0, tariffPlans: 0, staffSeats: 0, ...used },
    trial: null,
    ...patch,
  }
}

beforeEach(() => {
  loadPlanUsage.mockReset()
})

describe('evaluateQuota', () => {
  it('is open below the limit and at limit once used up', () => {
    expect(evaluateQuota(usage({}, { facilities: 0 }), 'facilities')).toEqual({ state: 'open' })
    expect(evaluateQuota(usage({}, { facilities: 1 }), 'facilities')).toEqual({
      state: 'limit',
      limit: 1,
      used: 1,
    })
  })

  it('treats a null limit as unlimited and 0 as nothing allowed', () => {
    expect(
      evaluateQuota(usage({ maxTariffPlans: null }, { tariffPlans: 50 }), 'tariffPlans'),
    ).toEqual({
      state: 'open',
    })
    expect(evaluateQuota(usage({ maxTariffPlans: 0 }), 'tariffPlans').state).toBe('limit')
  })

  it('reports an enforced expired trial before any limit', () => {
    const expired = usage({ maxFacilities: 0 }, {}, { source: 'trial_expired' })
    expect(evaluateQuota(expired, 'facilities')).toEqual({ state: 'trial_expired' })
    expect(evaluateQuota(expired, 'staffSeats')).toEqual({ state: 'trial_expired' })
  })

  it('is unknown without an answer', () => {
    expect(evaluateQuota(null, 'facilities')).toEqual({ state: 'unknown' })
  })

  it('tells a missing team feature apart from a full seat count', () => {
    const noFeature = usage({ maxStaffSeats: 3, features: [] }, { staffSeats: 0 })
    expect(evaluateQuota(noFeature, 'staffSeats')).toEqual({
      state: 'feature_missing',
      feature: 'team.management',
    })
    const full = usage({ maxStaffSeats: 3, features: ['team.management'] }, { staffSeats: 3 })
    expect(evaluateQuota(full, 'staffSeats')).toEqual({ state: 'limit', limit: 3, used: 3 })
  })

  it('does not apply the team feature to other quotas', () => {
    expect(evaluateQuota(usage({ features: [] }), 'facilities').state).toBe('open')
  })
})

describe('hasHeadroomFor', () => {
  it('reads the plan-usage endpoint', async () => {
    loadPlanUsage.mockResolvedValue(usage({}, { tariffPlans: 1 }))
    expect(await hasHeadroomFor('tariffPlans')).toBe(false)
    loadPlanUsage.mockResolvedValue(usage({ maxTariffPlans: 5 }, { tariffPlans: 1 }))
    expect(await hasHeadroomFor('tariffPlans')).toBe(true)
  })

  it('leaves the action enabled, with no limit banner, when plan-usage is unavailable', async () => {
    loadPlanUsage.mockResolvedValue(null)
    expect(await hasHeadroomFor('facilities')).toBe(true)
    expect(await loadQuotaGate('facilities')).toEqual({ state: 'unknown' })
  })

  it('blocks when the trial is expired', async () => {
    loadPlanUsage.mockResolvedValue(usage({}, {}, { source: 'trial_expired' }))
    expect(await hasHeadroomFor('facilities')).toBe(false)
  })
})
