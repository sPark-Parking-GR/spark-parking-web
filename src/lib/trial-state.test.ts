import { describe, expect, it } from 'vitest'
import type { OperatorPlanUsage } from '@spark/types'
import { trialState } from './trial-state'
import { ALL_ANALYTICS_SECTIONS } from '@spark/types'

function usage(patch: Partial<OperatorPlanUsage>): OperatorPlanUsage {
  return {
    operatorId: 'op1',
    planCode: 'trial',
    planName: 'Trial',
    status: 'TRIALING',
    source: 'subscription',
    entitlements: {
      maxFacilities: 1,
      maxTariffPlans: 1,
      maxStaffSeats: 0,
      features: [],
      commissionBps: 0,
      analytics: ALL_ANALYTICS_SECTIONS,
    },
    usage: { facilities: 0, tariffPlans: 0, staffSeats: 0 },
    trial: null,
    ...patch,
  }
}

const trial = (daysLeft: number, expired = false) => ({
  endsAt: '2026-12-20T00:00:00.000Z',
  daysLeft,
  expired,
})

describe('trialState', () => {
  it('is none without usage or without a trial', () => {
    expect(trialState(null)).toEqual({ kind: 'none' })
    expect(trialState(usage({ trial: null }))).toEqual({ kind: 'none' })
  })

  it('counts down quietly while there is time', () => {
    expect(trialState(usage({ trial: trial(10) }))).toEqual({
      kind: 'active',
      daysLeft: 10,
      warn: false,
    })
  })

  it('warns at three days or fewer', () => {
    expect(trialState(usage({ trial: trial(4) }))).toMatchObject({ warn: false })
    expect(trialState(usage({ trial: trial(3) }))).toMatchObject({ warn: true })
    expect(trialState(usage({ trial: trial(0) }))).toMatchObject({ warn: true })
  })

  it('is expired only when the API enforces it', () => {
    expect(trialState(usage({ source: 'trial_expired', trial: trial(0, true) }))).toEqual({
      kind: 'expired',
    })
  })

  it('stays silent when the trial has lapsed but billing is off and nothing is enforced', () => {
    expect(trialState(usage({ trial: trial(0, true) }))).toEqual({ kind: 'none' })
  })
})
