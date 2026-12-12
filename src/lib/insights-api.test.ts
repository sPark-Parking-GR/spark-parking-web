import { beforeEach, describe, expect, it, vi } from 'vitest'

const apiFetch = vi.fn()

vi.mock('./api', () => ({ apiFetch: (...args: unknown[]) => apiFetch(...args) }))

import {
  getInsightsOverview,
  listOperatorAlerts,
  loadInsightsOverview,
  loadOperatorAlerts,
  markAlertRead,
  markAllAlertsRead,
} from './insights-api'
import { parseInsightsDays } from './insights-schema'

beforeEach(() => {
  apiFetch.mockReset().mockResolvedValue({})
})

describe('insights overview', () => {
  it('asks for one facility, with the range only when given', async () => {
    await getInsightsOverview({ facilityId: 'f1' })
    expect(apiFetch).toHaveBeenLastCalledWith('/operator-insights/overview?facilityId=f1')
    await getInsightsOverview({ facilityId: 'f1', days: 90 })
    expect(apiFetch).toHaveBeenLastCalledWith('/operator-insights/overview?facilityId=f1&days=90')
  })

  it('refuses a range the API does not offer before calling it', () => {
    expect(() => getInsightsOverview({ facilityId: 'f1', days: 14 as 7 })).toThrow()
    expect(() => getInsightsOverview({ facilityId: ' ' })).toThrow()
    expect(apiFetch).not.toHaveBeenCalled()
  })

  it('loads as null instead of throwing', async () => {
    apiFetch.mockRejectedValue(new Error('down'))
    expect(await loadInsightsOverview({ facilityId: 'f1' })).toBeNull()
  })
})

describe('operator alerts', () => {
  it('lists with no query, or with the filters set', async () => {
    await listOperatorAlerts()
    expect(apiFetch).toHaveBeenLastCalledWith('/operator-insights/alerts')
    await listOperatorAlerts({ unreadOnly: true, limit: 3 })
    expect(apiFetch).toHaveBeenLastCalledWith('/operator-insights/alerts?unreadOnly=true&limit=3')
  })

  it('refuses a page larger than 50', () => {
    expect(() => listOperatorAlerts({ limit: 51 })).toThrow()
  })

  it('loads as null instead of throwing', async () => {
    apiFetch.mockRejectedValue(new Error('down'))
    expect(await loadOperatorAlerts()).toBeNull()
  })

  it('POSTs a read, one or all', async () => {
    await markAlertRead('a1')
    expect(apiFetch).toHaveBeenLastCalledWith('/operator-insights/alerts/a1/read', {
      method: 'POST',
    })
    await markAllAlertsRead()
    expect(apiFetch).toHaveBeenLastCalledWith('/operator-insights/alerts/read-all', {
      method: 'POST',
    })
  })
})

describe('parseInsightsDays', () => {
  it('keeps 7, 30 and 90 and falls back to 30', () => {
    expect(parseInsightsDays('7')).toBe(7)
    expect(parseInsightsDays('90')).toBe(90)
    expect(parseInsightsDays('14')).toBe(30)
    expect(parseInsightsDays(undefined)).toBe(30)
    expect(parseInsightsDays('abc')).toBe(30)
  })
})
