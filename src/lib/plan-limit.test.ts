import { describe, expect, it, vi } from 'vitest'

vi.mock('./api', () => {
  class ApiError extends Error {
    constructor(
      message: string,
      readonly status: number,
      readonly errors?: unknown,
      readonly code?: string,
    ) {
      super(message)
    }
  }
  return { ApiError }
})

import { ApiError } from './api'
import {
  isEntitlementLimitError,
  isFeatureRequiredError,
  isNotVerifiedError,
  isTrialExpiredError,
} from './plan-limit'

const err = (code: string) => new ApiError('x', 409, undefined, code)

describe('plan refusal helpers', () => {
  it('matches each refusal by its code only', () => {
    expect(isTrialExpiredError(err('TRIAL_EXPIRED'))).toBe(true)
    expect(isNotVerifiedError(err('OPERATOR_NOT_VERIFIED'))).toBe(true)
    expect(isEntitlementLimitError(err('ENTITLEMENT_LIMIT_EXCEEDED'))).toBe(true)
    expect(isFeatureRequiredError(err('SUBSCRIPTION_FEATURE_REQUIRED'))).toBe(true)
  })

  it('does not confuse them or match other errors', () => {
    expect(isTrialExpiredError(err('ENTITLEMENT_LIMIT_EXCEEDED'))).toBe(false)
    expect(isNotVerifiedError(err('TRIAL_EXPIRED'))).toBe(false)
    expect(isTrialExpiredError(new Error('TRIAL_EXPIRED'))).toBe(false)
    expect(isNotVerifiedError(undefined)).toBe(false)
  })
})
