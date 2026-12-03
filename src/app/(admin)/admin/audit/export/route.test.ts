import { beforeEach, describe, expect, it, vi } from 'vitest'

const apiResponse = vi.fn()

vi.mock('@/lib/api', () => {
  class ApiError extends Error {
    constructor(
      message: string,
      readonly status: number,
    ) {
      super(message)
    }
  }
  class AuthRequiredError extends Error {}
  return { ApiError, AuthRequiredError, apiResponse: (...args: unknown[]) => apiResponse(...args) }
})

import { ApiError, AuthRequiredError } from '@/lib/api'
import { GET } from './route'

function req(query: string, headers: Record<string, string> = { 'sec-fetch-site': 'same-origin' }) {
  return new Request(`http://localhost/admin/audit/export${query}`, { headers })
}

function upstream(body: string, disposition: string) {
  return new Response(body, { status: 200, headers: { 'content-disposition': disposition } })
}

beforeEach(() => {
  apiResponse.mockReset()
})

describe('GET /admin/audit/export', () => {
  it('forwards the filter and format to the API and streams the body back as a download', async () => {
    apiResponse.mockResolvedValue(
      upstream('"id"\r\n', 'attachment; filename="audit-log-2026-12-02T10-00-00-000Z.csv"'),
    )

    const res = await GET(req('?format=csv&action=facility.updated&actorQuery=%20jane%20'))

    expect(apiResponse).toHaveBeenCalledWith(
      '/admin/audit-log/export?action=facility.updated&actorQuery=jane&format=csv',
    )
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toContain('text/csv')
    expect(res.headers.get('content-disposition')).toBe(
      'attachment; filename="audit-log-2026-12-02T10-00-00-000Z.csv"',
    )
    expect(res.headers.get('cache-control')).toBe('no-store')
    expect(res.headers.get('x-content-type-options')).toBe('nosniff')
    expect(await res.text()).toBe('"id"\r\n')
  })

  it('refuses a download started from another site before calling the API', async () => {
    const res = await GET(req('?format=csv', { 'sec-fetch-site': 'cross-site' }))

    expect(res.status).toBe(403)
    expect(apiResponse).not.toHaveBeenCalled()
  })

  it('rejects an unknown format with 400', async () => {
    const res = await GET(req('?format=xlsx'))

    expect(res.status).toBe(400)
    expect(apiResponse).not.toHaveBeenCalled()
  })

  it('passes the API refusal through, so a platform admin gets 403', async () => {
    apiResponse.mockImplementation(async () => {
      throw new ApiError('Forbidden', 403)
    })

    expect((await GET(req('?format=json'))).status).toBe(403)
  })

  it('answers 401 when the session is gone', async () => {
    apiResponse.mockImplementation(async () => {
      throw new AuthRequiredError()
    })

    expect((await GET(req(''))).status).toBe(401)
  })

  it('never passes on a filename it did not expect', async () => {
    apiResponse.mockResolvedValue(upstream('[]', 'attachment; filename="x.csv"; evil=1'))

    const res = await GET(req('?format=json'))

    expect(res.headers.get('content-disposition')).toBe('attachment; filename="audit-log.json"')
  })
})
