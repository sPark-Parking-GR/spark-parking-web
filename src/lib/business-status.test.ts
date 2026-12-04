import { describe, expect, it } from 'vitest'
import { businessStatus, nextSetupStep } from './business-status'

const live = { isActive: true, isPublished: true }

describe('businessStatus', () => {
  it('reports awaiting review before anything else', () => {
    expect(businessStatus('PENDING', live)).toBe('pending_verification')
    expect(businessStatus('PENDING', null)).toBe('pending_verification')
  })

  it('reports suspension', () => {
    expect(businessStatus('SUSPENDED', live)).toBe('suspended')
  })

  it('is live only when the facility is active and published', () => {
    expect(businessStatus('VERIFIED', live)).toBe('live')
    expect(businessStatus('VERIFIED', { isActive: true, isPublished: false })).toBe('unpublished')
    expect(businessStatus('VERIFIED', { isActive: false, isPublished: true })).toBe('unpublished')
    expect(businessStatus('VERIFIED', null)).toBe('unpublished')
  })
})

describe('nextSetupStep', () => {
  it('names the first missing step, or none when finished', () => {
    expect(nextSetupStep({ business: false, facility: true, tariff: true })).toBe('business')
    expect(nextSetupStep({ business: true, facility: false, tariff: false })).toBe('facility')
    expect(nextSetupStep({ business: true, facility: true, tariff: false })).toBe('tariff')
    expect(nextSetupStep({ business: true, facility: true, tariff: true })).toBeNull()
  })
})
