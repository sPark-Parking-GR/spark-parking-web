import { describe, expect, it } from 'vitest'
import { businessProfileSchema, lockedIdentityFields } from './business-profile-schema'

const valid = {
  legalName: 'Acme Parking IKE',
  taxId: 'el123456789',
  phone: '+30 210 1234567',
  website: '',
  billingAddress: '',
}

describe('businessProfileSchema', () => {
  it('accepts the required fields and upper-cases the tax id', () => {
    const parsed = businessProfileSchema.parse(valid)
    expect(parsed.taxId).toBe('EL123456789')
  })

  it.each([
    [{ legalName: 'A' }, 'legalNameRequired'],
    [{ taxId: '!' }, 'taxIdInvalid'],
    [{ phone: 'abc' }, 'phoneInvalid'],
    [{ website: 'javascript:alert(1)' }, 'websiteInvalid'],
    [{ website: 'example.com' }, 'websiteInvalid'],
  ])('rejects %j', (patch, message) => {
    const result = businessProfileSchema.safeParse({ ...valid, ...patch })
    expect(result.success ? [] : result.error.issues.map((issue) => issue.message)).toEqual([
      message,
    ])
  })

  it('accepts an https website', () => {
    expect(businessProfileSchema.safeParse({ ...valid, website: 'https://acme.gr' }).success).toBe(
      true,
    )
  })
})

describe('lockedIdentityFields', () => {
  const filled = { legalName: 'Acme', taxId: 'EL1' }

  it('locks nothing while the operator is pending', () => {
    expect(lockedIdentityFields('PENDING', filled)).toEqual({ legalName: false, taxId: false })
  })

  it('locks filled identity fields once verified or suspended', () => {
    expect(lockedIdentityFields('VERIFIED', filled)).toEqual({ legalName: true, taxId: true })
    expect(lockedIdentityFields('SUSPENDED', filled)).toEqual({ legalName: true, taxId: true })
  })

  it('leaves an empty field editable so it can still be filled in', () => {
    expect(lockedIdentityFields('VERIFIED', { legalName: null, taxId: ' ' })).toEqual({
      legalName: false,
      taxId: false,
    })
  })
})
