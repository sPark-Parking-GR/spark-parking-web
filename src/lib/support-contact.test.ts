import { describe, expect, it } from 'vitest'
import { parseSupportEmail, supportMailto } from './support-contact'

describe('parseSupportEmail', () => {
  it.each([undefined, '', '   '])('treats %j as no address', (raw) => {
    expect(parseSupportEmail(raw)).toBeNull()
  })

  it('accepts and normalises an address', () => {
    expect(parseSupportEmail(' Support@SparkParking.gr ')).toBe('support@sparkparking.gr')
  })

  it.each(['not-an-email', 'a@b', 'mailto:a@b.gr'])('rejects %j', (raw) => {
    expect(parseSupportEmail(raw)).toBeNull()
  })
})

describe('supportMailto', () => {
  it('builds a mailto link, or nothing without an address', () => {
    expect(supportMailto('help@sparkparking.gr')).toBe('mailto:help@sparkparking.gr')
    expect(supportMailto(null)).toBeNull()
  })
})
