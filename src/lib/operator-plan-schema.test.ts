import { describe, expect, it } from 'vitest'
import { operatorPlanDraftSchema, trialDaysInputToValue } from './operator-plan-schema'

const draft = {
  code: 'basic',
  name: 'Basic',
  description: '',
  priceCents: 1500,
  currency: 'EUR',
  interval: 'MONTHLY' as const,
  entitlements: {
    maxFacilities: 1,
    maxTariffPlans: 1,
    maxStaffSeats: 0,
    features: [],
    commissionBps: 0,
  },
  isPublic: true,
  sortOrder: 0,
  trialDays: null as number | null,
}

const messages = (patch: Record<string, unknown>) => {
  const result = operatorPlanDraftSchema.safeParse({ ...draft, ...patch })
  return result.success ? [] : result.error.issues.map((issue) => issue.message)
}

describe('trialDays on the operator plan draft', () => {
  it('is optional on an ordinary plan', () => {
    expect(messages({})).toEqual([])
    expect(messages({ trialDays: 30 })).toEqual([])
  })

  it('is required on the trial plan', () => {
    expect(messages({ code: 'trial', trialDays: null })).toEqual(['validation.trialDaysRequired'])
    expect(messages({ code: 'trial', trialDays: 14 })).toEqual([])
  })

  it('accepts 0 and 365 and nothing beyond', () => {
    expect(messages({ trialDays: 0 })).toEqual([])
    expect(messages({ trialDays: 365 })).toEqual([])
    expect(messages({ trialDays: 366 })).toEqual(['validation.trialDaysMax'])
    expect(messages({ trialDays: -1 })).toEqual(['validation.trialDaysMin'])
  })

  it('rejects fractions and unparseable input', () => {
    expect(messages({ trialDays: 1.5 })).toEqual(['validation.trialDaysInvalid'])
    expect(messages({ trialDays: Number.NaN })).toEqual(['validation.trialDaysInvalid'])
  })
})

describe('trialDaysInputToValue', () => {
  it('maps an empty box to null and anything else to a number', () => {
    expect(trialDaysInputToValue('')).toBeNull()
    expect(trialDaysInputToValue('  ')).toBeNull()
    expect(trialDaysInputToValue('14')).toBe(14)
    expect(trialDaysInputToValue('abc')).toBeNaN()
  })
})
