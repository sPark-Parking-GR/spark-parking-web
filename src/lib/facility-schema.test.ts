import { describe, expect, it } from 'vitest'
import { buildFacilityFormSchema } from './facility-schema'

const BASE = {
  name: 'Garage',
  address: '1 Ermou St',
  lat: '37.97',
  lng: '23.72',
  totalCapacity: '10',
  onlineQuota: '5',
  vehicleTypes: ['car'],
}

describe('facility schema amenities', () => {
  it('accepts vocabulary keys and removes duplicates', () => {
    const result = buildFacilityFormSchema(true).safeParse({
      ...BASE,
      amenities: ['cctv', 'valet', 'cctv'],
    })
    expect(result.success && result.data.amenities).toEqual(['cctv', 'valet'])
  })

  it('rejects a key outside the vocabulary', () => {
    const result = buildFacilityFormSchema(true).safeParse({ ...BASE, amenities: ['cctv', 'wifi'] })
    expect(result.success).toBe(false)
    expect(result.error?.issues[0]?.message).toBe('validation.amenityInvalid')
  })

  it('treats an absent field as undefined and an empty list as cleared', () => {
    const schema = buildFacilityFormSchema(true)
    const absent = schema.safeParse({ ...BASE, amenities: null })
    expect(absent.success && absent.data.amenities).toBeUndefined()
    const empty = schema.safeParse({ ...BASE, amenities: [] })
    expect(empty.success && empty.data.amenities).toEqual([])
  })
})
