import type {
  MonthlyRating,
  RatingBenchmark,
  RatingDistribution,
  ReviewStarRating,
} from '@spark/types'

const STAR_ORDER: readonly ReviewStarRating[] = [5, 4, 3, 2, 1]
const LEVEL_THRESHOLD = 0.05
const MAX_STARS = 5

export function formatRatingAverage(average: number | null, locale: string): string {
  if (average === null) return '—'
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(average)
}

/** Share of a five-star scale, as a percentage: the width of the filled stars. */
export function starFillPercent(value: number | null): number {
  if (value === null) return 0
  return Math.round((Math.min(MAX_STARS, Math.max(0, value)) / MAX_STARS) * 1000) / 10
}

export interface DistributionRow {
  stars: ReviewStarRating
  count: number
  /** 0 to 100, of all reviews. */
  percent: number
}

export function distributionRows(distribution: RatingDistribution): DistributionRow[] {
  const total = STAR_ORDER.reduce((sum, stars) => sum + distribution[stars], 0)
  return STAR_ORDER.map((stars) => ({
    stars,
    count: distribution[stars],
    percent: total === 0 ? 0 : Math.round((distribution[stars] / total) * 1000) / 10,
  }))
}

export type BenchmarkDirection = 'above' | 'below' | 'level' | 'unknown'

export interface BenchmarkView {
  direction: BenchmarkDirection
  /** Own average minus the area average, one decimal; null when either is unknown. */
  difference: number | null
  areaAverage: number | null
  areaCount: number
  radiusKm: number
}

export function benchmarkView(
  ownAverage: number | null,
  benchmark: RatingBenchmark,
): BenchmarkView {
  const radiusKm = benchmark.radiusMeters / 1000
  const { areaAverage, areaCount } = benchmark
  if (ownAverage === null || areaAverage === null) {
    return { direction: 'unknown', difference: null, areaAverage, areaCount, radiusKm }
  }
  const difference = Math.round((ownAverage - areaAverage) * 10) / 10
  const direction =
    Math.abs(ownAverage - areaAverage) < LEVEL_THRESHOLD
      ? 'level'
      : ownAverage > areaAverage
        ? 'above'
        : 'below'
  return { direction, difference, areaAverage, areaCount, radiusKm }
}

export interface TrendPoint {
  month: string
  average: number
  count: number
}

/** Months with no reviews have no average and are left out rather than drawn as zero. */
export function trendPoints(monthly: readonly MonthlyRating[]): TrendPoint[] {
  return monthly.flatMap((m) =>
    m.average === null ? [] : [{ month: m.month, average: m.average, count: m.count }],
  )
}
