import { describe, expect, it } from 'vitest'
import { groupSelectedAmenities, humanizeAmenityKey } from './facility-amenities'

describe('groupSelectedAmenities', () => {
  it('orders by vocabulary and separates legacy keys', () => {
    const { groups, legacy } = groupSelectedAmenities(['valet', 'free', 'covered', 'cctv', 'free'])
    expect(groups).toEqual([
      { category: 'access', keys: ['covered'] },
      { category: 'security', keys: ['cctv'] },
      { category: 'vehicles', keys: ['valet'] },
    ])
    expect(legacy).toEqual(['free'])
  })
})

describe('humanizeAmenityKey', () => {
  it('turns a raw key into readable text', () => {
    expect(humanizeAmenityKey('free_wifi')).toBe('Free wifi')
  })
})
