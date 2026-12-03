import { forwardedClientIpHeaders } from './client-ip-forwarding'

/**
 * The one way this server sends a request to the API: `fetch`, plus the end user's signed
 * address (client-ip-forwarding.ts). Without that the API throttles and audits every portal
 * user as this server. `forwarding-fetch.test.ts` fails the build on any other `fetch(` in src.
 */
export async function forwardingFetch(url: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers)
  const forwarded = await forwardedClientIpHeaders(url, init.method ?? 'GET')
  for (const [name, value] of Object.entries(forwarded)) headers.set(name, value)
  return fetch(url, { ...init, headers })
}
