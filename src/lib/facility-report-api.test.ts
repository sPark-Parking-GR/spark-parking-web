import { beforeEach, describe, expect, it, vi } from 'vitest'

const apiFetch = vi.fn()

vi.mock('./api', () => ({ apiFetch: (...args: unknown[]) => apiFetch(...args) }))

import { listFacilityReports, setFacilityReportStatus } from './facility-report-api'
import { parseReportFilter, reviewTargetsFor } from './facility-report-schema'

const report = {
  id: 'r1',
  facilityId: 'f1',
  facilityName: 'Central Lot',
  reporterId: 'u1',
  reason: 'closed',
  note: null,
  status: 'OPEN',
  reviewedAt: null,
  reviewedBy: null,
  createdAt: '2026-12-01T10:00:00.000Z',
}

beforeEach(() => apiFetch.mockReset())

describe('listFacilityReports', () => {
  it('sends the filter and paging as query parameters', async () => {
    apiFetch.mockResolvedValue({ items: [report], total: 1, skip: 20, take: 20 })
    const result = await listFacilityReports({ skip: 20, take: 20, status: 'OPEN' })
    expect(apiFetch).toHaveBeenCalledWith('/admin/facility-reports?skip=20&take=20&status=OPEN')
    expect(result.items[0]?.facilityName).toBe('Central Lot')
  })

  it('omits the query string when nothing is set', async () => {
    apiFetch.mockResolvedValue({ items: [], total: 0, skip: 0, take: 20 })
    await listFacilityReports({})
    expect(apiFetch).toHaveBeenCalledWith('/admin/facility-reports')
  })

  it('rejects a status the API does not know before calling it', async () => {
    await expect(listFacilityReports({ status: 'CLOSED' as unknown as 'OPEN' })).rejects.toThrow()
    expect(apiFetch).not.toHaveBeenCalled()
  })

  it('rejects a malformed response', async () => {
    apiFetch.mockResolvedValue({ items: [{ id: 'r1' }], total: 1, skip: 0, take: 20 })
    await expect(listFacilityReports({})).rejects.toThrow()
  })
})

describe('setFacilityReportStatus', () => {
  it('PATCHes the new status to the report', async () => {
    apiFetch.mockResolvedValue({ ...report, status: 'DISMISSED' })
    const result = await setFacilityReportStatus('r1', 'DISMISSED')
    expect(apiFetch).toHaveBeenCalledWith('/admin/facility-reports/r1', {
      method: 'PATCH',
      body: JSON.stringify({ status: 'DISMISSED' }),
    })
    expect(result.status).toBe('DISMISSED')
  })

  it('refuses to reopen a report', async () => {
    await expect(setFacilityReportStatus('r1', 'OPEN' as unknown as 'REVIEWED')).rejects.toThrow()
    expect(apiFetch).not.toHaveBeenCalled()
  })
})

describe('report helpers', () => {
  it('offers only the transitions the API allows', () => {
    expect(reviewTargetsFor('OPEN')).toEqual(['REVIEWED', 'DISMISSED'])
    expect(reviewTargetsFor('REVIEWED')).toEqual(['DISMISSED'])
    expect(reviewTargetsFor('DISMISSED')).toEqual(['REVIEWED'])
  })

  it('defaults the filter to open', () => {
    expect(parseReportFilter(undefined)).toBe('OPEN')
    expect(parseReportFilter('bogus')).toBe('OPEN')
    expect(parseReportFilter('all')).toBe('ALL')
    expect(parseReportFilter('dismissed')).toBe('DISMISSED')
  })
})
