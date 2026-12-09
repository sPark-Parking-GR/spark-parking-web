import { beforeEach, describe, expect, it, vi } from 'vitest'

const apiFetch = vi.fn()

vi.mock('./api', () => ({ apiFetch: (...args: unknown[]) => apiFetch(...args) }))

import {
  getAdminEngagementStats,
  getAdminFacilityStats,
  getAdminSearchStats,
  getAdminSubscriptionStats,
  getAdminUserStats,
} from './admin-analytics-api'
import { parseAdminAnalyticsTab, parseEngagementKind } from './admin-analytics-schema'

const range = { from: '2026-11-09T00:00:00.000Z', to: '2026-12-10T00:00:00.000Z' }
const QS = 'from=2026-11-09T00%3A00%3A00.000Z&to=2026-12-10T00%3A00%3A00.000Z'

beforeEach(() => {
  apiFetch.mockReset().mockResolvedValue({})
})

describe('platform analytics client', () => {
  it.each([
    ['users', getAdminUserStats],
    ['facilities', getAdminFacilityStats],
    ['subscriptions', getAdminSubscriptionStats],
    ['search', getAdminSearchStats],
  ] as const)('asks /admin/analytics/%s for the range', async (path, call) => {
    await call(range)
    expect(apiFetch).toHaveBeenCalledWith(`/admin/analytics/${path}?${QS}`)
  })

  it('adds the kind to engagement only when one is chosen', async () => {
    await getAdminEngagementStats(range)
    expect(apiFetch).toHaveBeenLastCalledWith(`/admin/analytics/engagement?${QS}`)
    await getAdminEngagementStats(range, 'FREE_PUBLIC')
    expect(apiFetch).toHaveBeenLastCalledWith(`/admin/analytics/engagement?${QS}&kind=FREE_PUBLIC`)
  })

  it('refuses a malformed range or kind before calling the API', () => {
    expect(() => getAdminUserStats({ from: 'yesterday', to: range.to })).toThrow()
    expect(() => getAdminEngagementStats(range, 'GARAGE' as 'BUSINESS')).toThrow()
    expect(apiFetch).not.toHaveBeenCalled()
  })
})

describe('tab and kind parsing', () => {
  it('falls back to the overview and to no kind filter', () => {
    expect(parseAdminAnalyticsTab('search')).toBe('search')
    expect(parseAdminAnalyticsTab('nope')).toBe('overview')
    expect(parseAdminAnalyticsTab(undefined)).toBe('overview')
    expect(parseEngagementKind('BUSINESS')).toBe('BUSINESS')
    expect(parseEngagementKind('x')).toBeUndefined()
  })
})
