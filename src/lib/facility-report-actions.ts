'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { hasPlatformPermission } from '@spark/types'
import { ApiError, AuthRequiredError } from './api'
import { setFacilityReportStatus } from './facility-report-api'
import { facilityReportIdSchema, facilityReportReviewStatusSchema } from './facility-report-schema'
import { getActiveSession } from './session'

const PAGE_PATH = '/admin/reports'

export type FacilityReportErrorKey =
  'errors.forbidden' | 'errors.notFound' | 'errors.rateLimited' | 'errors.genericError'

export type FacilityReportActionResult =
  { ok: true } | { ok: false; errorKey: FacilityReportErrorKey }

function failure(errorKey: FacilityReportErrorKey): FacilityReportActionResult {
  return { ok: false, errorKey }
}

export async function setFacilityReportStatusAction(
  id: string,
  status: string,
): Promise<FacilityReportActionResult> {
  const session = await getActiveSession()
  if (!session.user || !hasPlatformPermission(session.user.role, 'platform:tenant.write')) {
    return failure('errors.forbidden')
  }

  const parsedId = facilityReportIdSchema.safeParse(id)
  const parsedStatus = facilityReportReviewStatusSchema.safeParse(status)
  if (!parsedId.success || !parsedStatus.success) return failure('errors.genericError')

  try {
    await setFacilityReportStatus(parsedId.data, parsedStatus.data)
  } catch (err) {
    if (err instanceof AuthRequiredError) redirect('/login')
    if (err instanceof ApiError) {
      if (err.status === 403) return failure('errors.forbidden')
      if (err.status === 404) return failure('errors.notFound')
      if (err.status === 429) return failure('errors.rateLimited')
    }
    return failure('errors.genericError')
  }

  revalidatePath(PAGE_PATH)
  return { ok: true }
}
