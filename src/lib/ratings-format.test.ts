import { describe, expect, it } from 'vitest'
import {
  benchmarkView,
  distributionRows,
  formatRatingAverage,
  starFillPercent,
  trendPoints,
} from './ratings-format'
import { parseReviewFilters } from './ratings-schema'

describe('formatRatingAverage', () => {
  it('always shows one decimal, in the locale', () => {
    expect(formatRatingAverage(4, 'en-IE')).toBe('4.0')
    expect(formatRatingAverage(4.4, 'el-GR')).toBe('4,4')
    expect(formatRatingAverage(null, 'en-IE')).toBe('—')
  })
})

describe('starFillPercent', () => {
  it('maps a rating onto the width of five stars', () => {
    expect(starFillPercent(null)).toBe(0)
    expect(starFillPercent(2.5)).toBe(50)
    expect(starFillPercent(4.4)).toBe(88)
    expect(starFillPercent(9)).toBe(100)
  })
})

describe('distributionRows', () => {
  it('lists five stars first, with each share of the total', () => {
    const rows = distributionRows({ 1: 1, 2: 0, 3: 1, 4: 2, 5: 4 })
    expect(rows.map((r) => r.stars)).toEqual([5, 4, 3, 2, 1])
    expect(rows[0]).toEqual({ stars: 5, count: 4, percent: 50 })
    expect(rows[3]).toEqual({ stars: 2, count: 0, percent: 0 })
  })

  it('does not divide by zero when there are no reviews', () => {
    expect(distributionRows({ 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }).every((r) => r.percent === 0)).toBe(
      true,
    )
  })
})

describe('benchmarkView', () => {
  const area = { areaAverage: 4.1, areaCount: 7, radiusMeters: 3000 }

  it('compares the own average with the area in kilometres', () => {
    expect(benchmarkView(4.4, area)).toEqual({
      direction: 'above',
      difference: 0.3,
      areaAverage: 4.1,
      areaCount: 7,
      radiusKm: 3,
    })
    expect(benchmarkView(3.6, area).direction).toBe('below')
    expect(benchmarkView(4.1, area).direction).toBe('level')
  })

  it('has nothing to compare without an own or an area average', () => {
    expect(benchmarkView(null, area).direction).toBe('unknown')
    expect(benchmarkView(4.4, { ...area, areaAverage: null, areaCount: 0 })).toMatchObject({
      direction: 'unknown',
      difference: null,
    })
  })
})

describe('trendPoints', () => {
  it('leaves out months without reviews', () => {
    expect(
      trendPoints([
        { month: '2026-10', average: null, count: 0 },
        { month: '2026-11', average: 4.5, count: 2 },
      ]),
    ).toEqual([{ month: '2026-11', average: 4.5, count: 2 }])
  })
})

describe('parseReviewFilters', () => {
  it('reads valid filters and drops malformed ones', () => {
    expect(parseReviewFilters({ rating: '2', comment: '1', cursor: 'abc' })).toEqual({
      rating: 2,
      withComment: true,
      cursor: 'abc',
    })
    expect(parseReviewFilters({ rating: '9', comment: 'yes' })).toEqual({})
    expect(parseReviewFilters({})).toEqual({})
  })
})
