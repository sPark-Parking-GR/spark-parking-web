import { z } from 'zod'
import { FACILITY_REPORT_REASONS, FACILITY_REPORT_STATUSES } from '@spark/types'

export const FACILITY_REPORT_REVIEW_STATUSES = ['REVIEWED', 'DISMISSED'] as const
export type FacilityReportReviewStatus = (typeof FACILITY_REPORT_REVIEW_STATUSES)[number]

export const FACILITY_REPORT_PAGE_SIZE = 20

const statusSchema = z.enum(FACILITY_REPORT_STATUSES)

export const facilityReportSchema = z.object({
  id: z.string(),
  facilityId: z.string(),
  facilityName: z.string(),
  reporterId: z.string(),
  reason: z.string(),
  note: z.string().nullable(),
  status: statusSchema,
  reviewedAt: z.string().nullable(),
  reviewedBy: z.string().nullable(),
  createdAt: z.string(),
})

export type FacilityReport = z.infer<typeof facilityReportSchema>

export const facilityReportListSchema = z.object({
  items: z.array(facilityReportSchema),
  total: z.number().int().nonnegative(),
  skip: z.number().int().nonnegative(),
  take: z.number().int().nonnegative(),
})

export type FacilityReportList = z.infer<typeof facilityReportListSchema>

export const facilityReportListQuerySchema = z.object({
  skip: z.number().int().nonnegative().optional(),
  take: z.number().int().positive().max(100).optional(),
  status: statusSchema.optional(),
  facilityId: z.string().min(1).max(64).optional(),
})

export type FacilityReportListQuery = z.infer<typeof facilityReportListQuerySchema>

export const facilityReportIdSchema = z.string().min(1).max(64)
export const facilityReportReviewStatusSchema = z.enum(FACILITY_REPORT_REVIEW_STATUSES)

export type FacilityReportReason = (typeof FACILITY_REPORT_REASONS)[number]

export function isKnownReportReason(reason: string): reason is FacilityReportReason {
  return (FACILITY_REPORT_REASONS as readonly string[]).includes(reason)
}

export function reviewTargetsFor(status: FacilityReport['status']): FacilityReportReviewStatus[] {
  return FACILITY_REPORT_REVIEW_STATUSES.filter((target) => target !== status)
}

export const FACILITY_REPORT_FILTERS = [...FACILITY_REPORT_STATUSES, 'ALL'] as const
export type FacilityReportFilter = (typeof FACILITY_REPORT_FILTERS)[number]

export function parseReportFilter(raw: string | undefined): FacilityReportFilter {
  const upper = raw?.toUpperCase()
  return (FACILITY_REPORT_FILTERS as readonly string[]).includes(upper ?? '')
    ? (upper as FacilityReportFilter)
    : 'OPEN'
}
