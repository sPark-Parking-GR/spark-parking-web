import { z } from 'zod'
import { ApiError, AuthRequiredError, apiResponse } from '@/lib/api'
import { AUDIT_EXPORT_FORMATS, auditExportPath } from '@/lib/audit-api'
import { OPERATOR_ID_PATTERN } from '@/lib/operator-id'

const querySchema = z.object({
  format: z.enum(AUDIT_EXPORT_FORMATS).default('csv'),
  action: z.string().min(1).max(200).optional(),
  actorQuery: z.string().trim().min(1).max(200).optional(),
  operatorId: z.string().regex(OPERATOR_ID_PATTERN).optional(),
})

// The API names the file; only a name of this shape is passed on, so nothing it says can
// smuggle extra header parameters into the browser's download.
const FILENAME = /^audit-log-[0-9TZ-]+\.(csv|json)$/

function refuse(status: number): Response {
  return new Response(null, { status, headers: { 'Cache-Control': 'no-store' } })
}

/**
 * Relays the API's audit export to the browser as a download. The browser never talks to
 * the API, so this route holds the session and streams the body through untouched. The API
 * decides who may export (super admin only) and records the export; this only forwards.
 */
export async function GET(request: Request): Promise<Response> {
  // A download started from another site would still carry the lax session cookie. Nothing
  // would leave the victim's browser, but it would write an export row in their name.
  const fetchSite = request.headers.get('sec-fetch-site')
  if (fetchSite && fetchSite !== 'same-origin') return refuse(403)

  const parsed = querySchema.safeParse(
    Object.fromEntries(new URL(request.url).searchParams.entries()),
  )
  if (!parsed.success) return refuse(400)
  const { format, ...filter } = parsed.data

  let upstream: Response
  try {
    upstream = await apiResponse(auditExportPath(format, filter))
  } catch (err) {
    if (err instanceof AuthRequiredError) return refuse(401)
    if (err instanceof ApiError && err.status > 0) return refuse(err.status)
    return refuse(502)
  }

  const disposition = upstream.headers.get('content-disposition') ?? ''
  const filename = /filename="([^"]+)"/.exec(disposition)?.[1]
  const safeName = filename && FILENAME.test(filename) ? filename : `audit-log.${format}`

  return new Response(upstream.body, {
    status: 200,
    headers: {
      'Content-Type':
        format === 'csv' ? 'text/csv; charset=utf-8' : 'application/json; charset=utf-8',
      'Content-Disposition': `attachment; filename="${safeName}"`,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}
