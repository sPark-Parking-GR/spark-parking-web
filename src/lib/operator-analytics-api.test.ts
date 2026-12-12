import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { MyAnalyticsAccess } from '@spark/types'

const apiFetch = vi.fn()

vi.mock('./api', () => ({ apiFetch: (...args: unknown[]) => apiFetch(...args) }))

import {
  getInsightsPortfolio,
  getMyActivity,
  getMyAnalyticsAccess,
  getTeamPerformance,
  listMyAudit,
  listOperatorAudit,
  operatorAuditExportPath,
} from './operator-analytics-api'
import { canSee, pickOperatorAccess, visibleAcrossOperators } from './operator-analytics-access'
import {
  auditExportSearch,
  auditRangeIso,
  parseAuditFilterParams,
  parseTeamActivityTab,
} from './operator-analytics-schema'
import { groupActivitySeries } from './operator-analytics-format'

const FROM = '2026-11-09T00:00:00.000Z'
const TO = '2026-12-10T00:00:00.000Z'
const RANGE_QS = 'from=2026-11-09T00%3A00%3A00.000Z&to=2026-12-10T00%3A00%3A00.000Z'

beforeEach(() => {
  apiFetch.mockReset().mockResolvedValue({})
})

describe('operator analytics client', () => {
  it('reads the access list', async () => {
    await getMyAnalyticsAccess()
    expect(apiFetch).toHaveBeenCalledWith('/operator-analytics/access')
  })

  it('asks for the portfolio with the range and operator when given', async () => {
    await getInsightsPortfolio()
    expect(apiFetch).toHaveBeenLastCalledWith('/operator-insights/portfolio')
    await getInsightsPortfolio({ days: 30, operatorId: 'op1' })
    expect(apiFetch).toHaveBeenLastCalledWith('/operator-insights/portfolio?days=30&operatorId=op1')
  })

  it('asks the team and own-activity routes for the range', async () => {
    await getTeamPerformance({ from: FROM, to: TO, operatorId: 'op1' })
    expect(apiFetch).toHaveBeenLastCalledWith(`/operator-analytics/team?${RANGE_QS}&operatorId=op1`)
    await getMyActivity({ from: FROM, to: TO })
    expect(apiFetch).toHaveBeenLastCalledWith(`/operator-analytics/me?${RANGE_QS}`)
  })

  it('passes every audit filter to the owner feed', async () => {
    await listOperatorAudit({
      operatorId: 'op1',
      actorId: 'u1',
      action: 'booking.cancelled',
      facilityId: 'f1',
      from: FROM,
      to: TO,
      cursor: 'c1',
      limit: 25,
    })
    const [path] = apiFetch.mock.calls[0] as [string]
    const params = new URL(path, 'http://x').searchParams
    expect(path.startsWith('/operator-analytics/audit?')).toBe(true)
    expect(Object.fromEntries(params)).toEqual({
      operatorId: 'op1',
      actorId: 'u1',
      action: 'booking.cancelled',
      facilityId: 'f1',
      from: FROM,
      to: TO,
      cursor: 'c1',
      limit: '25',
    })
  })

  it('never sends an actor on the personal feed', async () => {
    await listMyAudit({ operatorId: 'op1', actorId: 'someone-else' } as never)
    expect(apiFetch).toHaveBeenLastCalledWith('/operator-analytics/me/audit?operatorId=op1')
  })

  it('builds the export path without paging', () => {
    expect(
      operatorAuditExportPath({
        operatorId: 'op1',
        action: 'review.replied',
        cursor: 'c',
        limit: 5,
      } as never),
    ).toBe('/operator-analytics/audit/export?operatorId=op1&action=review.replied')
  })

  it('refuses malformed input before calling the API', () => {
    expect(() => getTeamPerformance({ from: 'yesterday', to: TO })).toThrow()
    expect(() => listOperatorAudit({ limit: 101 })).toThrow()
    expect(() => listOperatorAudit({ limit: 0 })).toThrow()
    expect(() => getInsightsPortfolio({ days: 14 as 7 })).toThrow()
    expect(apiFetch).not.toHaveBeenCalled()
  })
})

describe('audit filter parameters', () => {
  it('keeps well-formed filters and drops the rest', () => {
    expect(
      parseAuditFilterParams({
        actorId: 'u1',
        action: 'booking.cancelled',
        from: '2026-12-01',
        to: 'tomorrow',
      }),
    ).toEqual({
      actorId: 'u1',
      action: 'booking.cancelled',
      facilityId: undefined,
      fromDay: '2026-12-01',
      toDay: undefined,
    })
    expect(parseAuditFilterParams({ from: '2026-13-45' }).fromDay).toBeUndefined()
  })

  it('turns days into a range cut at Athens midnight, ending the midnight after the last day', () => {
    expect(auditRangeIso('2026-12-01', '2026-12-03')).toEqual({
      from: '2026-11-30T22:00:00.000Z',
      to: '2026-12-03T22:00:00.000Z',
    })
    expect(auditRangeIso('2026-07-01', '2026-07-01')).toEqual({
      from: '2026-06-30T21:00:00.000Z',
      to: '2026-07-01T21:00:00.000Z',
    })
    expect(auditRangeIso('2026-03-29', '2026-03-29')).toEqual({
      from: '2026-03-28T22:00:00.000Z',
      to: '2026-03-29T21:00:00.000Z',
    })
    expect(auditRangeIso(undefined, undefined)).toEqual({ from: undefined, to: undefined })
  })

  it('writes the export link from the same filters', () => {
    expect(auditExportSearch('op1', { actorId: 'u1', fromDay: '2026-12-01' })).toBe(
      'operatorId=op1&actorId=u1&from=2026-12-01',
    )
  })
})

describe('tab selection', () => {
  it('falls back to the first tab the plan serves', () => {
    expect(parseTeamActivityTab('log', ['performance', 'log'])).toBe('log')
    expect(parseTeamActivityTab('log', ['performance'])).toBe('performance')
    expect(parseTeamActivityTab('nope', ['log'])).toBe('log')
    expect(parseTeamActivityTab('log', [])).toBeNull()
  })
})

describe('access selection', () => {
  const access: MyAnalyticsAccess = {
    operators: [
      { operatorId: 'a', operatorName: 'A', memberRole: 'ADMIN', visible: ['ratings'] },
      {
        operatorId: 'b',
        operatorName: 'B',
        memberRole: 'STAFF',
        visible: ['myActivity', 'ratings'],
      },
    ],
  }

  it('takes the named operator, else the first', () => {
    expect(pickOperatorAccess(access, 'b')?.operatorId).toBe('b')
    expect(pickOperatorAccess(access, 'zzz')?.operatorId).toBe('a')
    expect(pickOperatorAccess(access)?.operatorId).toBe('a')
    expect(pickOperatorAccess({ operators: [] })).toBeNull()
  })

  it('lists what any operator serves, once', () => {
    expect(visibleAcrossOperators(access).sort()).toEqual(['myActivity', 'ratings'])
  })

  it('answers false for no access at all', () => {
    expect(canSee(null, 'ratings')).toBe(false)
    expect(canSee(pickOperatorAccess(access), 'myActivity')).toBe(false)
  })
})

describe('activity series grouping', () => {
  it('adds the seven kinds into three families', () => {
    expect(
      groupActivitySeries([
        {
          day: '2026-12-01',
          checkIns: 4,
          checkOuts: 3,
          cancellations: 1,
          refunds: 2,
          reviewReplies: 1,
          facilityEdits: 2,
          tariffEdits: 3,
        },
      ]),
    ).toEqual([{ day: '2026-12-01', desk: 7, exceptions: 3, management: 6 }])
  })
})
