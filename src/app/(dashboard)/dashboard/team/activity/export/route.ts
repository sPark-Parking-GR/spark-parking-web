import { z } from 'zod'
import { ApiError, AuthRequiredError, apiResponse } from '@/lib/api'
import { operatorAuditExportPath } from '@/lib/operator-analytics-api'
import {
  OPERATOR_EXPORT_FILENAME,
  auditRangeIso,
  parseAuditFilterParams,
} from '@/lib/operator-analytics-schema'
import { getActiveSession } from '@/lib/session'

const querySchema = z.object({
  operatorId: z.string().trim().min(1).max(64).optional(),
  actorId: z.string().optional(),
  action: z.string().optional(),
  facilityId: z.string().optional(),
  from: z.string().optional(),
  to: z.string().optional(),
})

function refuse(status: number): Response {
  return new Response(null, { status, headers: { 'Cache-Control': 'no-store' } })
}

/**
 * Relays the owner's audit export to the browser as a download, the same way the platform
 * audit export is relayed: the browser never talks to the API, so this route holds the session
 * and streams the body through untouched. The API decides who may export and what the file
 * holds; this only forwards, and refuses a staff session before any request is made.
 */
export async function GET(request: Request): Promise<Response> {
  const fetchSite = request.headers.get('sec-fetch-site')
  if (fetchSite && fetchSite !== 'same-origin') return refuse(403)

  const session = await getActiveSession()
  if (session.user?.role !== 'operator_admin') return refuse(403)

  const parsed = querySchema.safeParse(
    Object.fromEntries(new URL(request.url).searchParams.entries()),
  )
  if (!parsed.success) return refuse(400)
  const { operatorId, ...raw } = parsed.data
  const filters = parseAuditFilterParams(raw)

  let upstream: Response
  try {
    upstream = await apiResponse(
      operatorAuditExportPath({
        operatorId,
        actorId: filters.actorId,
        action: filters.action,
        facilityId: filters.facilityId,
        ...auditRangeIso(filters.fromDay, filters.toDay),
      }),
    )
  } catch (err) {
    if (err instanceof AuthRequiredError) return refuse(401)
    if (err instanceof ApiError && err.status > 0) return refuse(err.status)
    return refuse(502)
  }

  const disposition = upstream.headers.get('content-disposition') ?? ''
  const filename = /filename="([^"]+)"/.exec(disposition)?.[1]
  const safeName =
    filename && OPERATOR_EXPORT_FILENAME.test(filename) ? filename : 'activity-log.csv'

  return new Response(upstream.body, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${safeName}"`,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}
