import { apiFetch } from './api'
import {
  facilityReportIdSchema,
  facilityReportListQuerySchema,
  facilityReportListSchema,
  facilityReportReviewStatusSchema,
  facilityReportSchema,
} from './facility-report-schema'
import type {
  FacilityReport,
  FacilityReportList,
  FacilityReportListQuery,
  FacilityReportReviewStatus,
} from './facility-report-schema'

export async function listFacilityReports(
  query: FacilityReportListQuery,
): Promise<FacilityReportList> {
  const parsed = facilityReportListQuerySchema.parse(query)
  const params = new URLSearchParams()
  if (parsed.skip !== undefined) params.set('skip', String(parsed.skip))
  if (parsed.take !== undefined) params.set('take', String(parsed.take))
  if (parsed.status) params.set('status', parsed.status)
  if (parsed.facilityId) params.set('facilityId', parsed.facilityId)
  const qs = params.toString()
  const body = await apiFetch<unknown>(`/admin/facility-reports${qs ? `?${qs}` : ''}`)
  return facilityReportListSchema.parse(body)
}

export async function setFacilityReportStatus(
  id: string,
  status: FacilityReportReviewStatus,
): Promise<FacilityReport> {
  const body = await apiFetch<unknown>(
    `/admin/facility-reports/${facilityReportIdSchema.parse(id)}`,
    {
      method: 'PATCH',
      body: JSON.stringify({ status: facilityReportReviewStatusSchema.parse(status) }),
    },
  )
  return facilityReportSchema.parse(body)
}
