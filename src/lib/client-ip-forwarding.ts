import { createHmac, randomBytes } from 'node:crypto'
import { isIP } from 'node:net'
import { headers } from 'next/headers'
import { unstable_rethrow } from 'next/navigation'
import { z } from 'zod'

/**
 * The browser never reaches the API: this server calls it, so without help the API would see
 * one address — ours — for every person signing in, share one rate-limit bucket among them
 * all, and stamp our address on every audit row. Each request to the API therefore carries
 * the end user's address, signed with the secret both apps hold, and the API trusts it only
 * when the signature verifies.
 *
 * Mirrors the API's src/common/client-ip/client-ip-signature.ts: the canonical string below
 * must stay byte-identical on both sides. The signature covers method, path, address, time and
 * nonce — not the query string or the body; it vouches for who is asking, not for what.
 */
export const CLIENT_IP_HEADER = 'x-spark-client-ip'
export const CLIENT_IP_SIGNATURE_HEADER = 'x-spark-client-ip-signature'

/**
 * Signed in place of an address when this server holds the secret but cannot tell who its
 * caller is: no usable X-Forwarded-For, or no incoming request at all. The API then treats the
 * call as ours on behalf of nobody in particular — throttled under our address, and never
 * pinning a lockout on whichever email tripped it.
 */
export const CLIENT_IP_UNKNOWN = 'unknown'

const VERSION = 'v1'
const CANONICAL_PREFIX = 'spark-client-ip/v1'
const MAX_IP_LENGTH = 64

const blankAsUnset = (value: unknown) =>
  typeof value === 'string' && value.trim() === '' ? undefined : value

const forwardingEnv = z.object({
  CLIENT_IP_FORWARDING_SECRET: z.preprocess(
    blankAsUnset,
    z.string().min(32, 'CLIENT_IP_FORWARDING_SECRET must be at least 32 characters').optional(),
  ),
  // How many proxies in front of this server append to X-Forwarded-For. Vercel replaces the
  // header with the client's address, which is one hop; nginx with $proxy_add_x_forwarded_for
  // in front of a self-hosted container is one too, Cloudflare then nginx is two.
  CLIENT_IP_PROXY_HOPS: z.preprocess(
    blankAsUnset,
    z.coerce.number().int().min(1).max(10).default(1),
  ),
})

type ForwardingConfig = { secret: string | undefined; hops: number }

function parseForwardingConfig(): ForwardingConfig {
  const parsed = forwardingEnv.parse({
    CLIENT_IP_FORWARDING_SECRET: process.env['CLIENT_IP_FORWARDING_SECRET'],
    CLIENT_IP_PROXY_HOPS: process.env['CLIENT_IP_PROXY_HOPS'],
  })
  return { secret: parsed.CLIENT_IP_FORWARDING_SECRET, hops: parsed.CLIENT_IP_PROXY_HOPS }
}

const warned = new Set<string>()

// Once per process per kind: a misconfiguration must be loud at the first request, not on
// every one after it.
function warnOnce(kind: string, message: string): void {
  if (warned.has(kind)) return
  warned.add(kind)
  console.warn(`[client-ip-forwarding] ${message}`)
}

/**
 * Checks the forwarding settings at server start (src/instrumentation.ts), so a typo stops the
 * server there rather than surfacing later. Throws on an invalid value; warns in production
 * when the secret is unset, because every portal user is then throttled and audited as this
 * server. The API warns at its own boot when its side is unset; neither can see the other's,
 * so both must be set to the same value.
 */
export function validateClientIpForwarding(isProduction: boolean): void {
  const { secret } = parseForwardingConfig()
  if (isProduction && !secret) {
    warnOnce(
      'unset',
      'CLIENT_IP_FORWARDING_SECRET is unset: the API will throttle and audit every portal user under this server’s address. Set the same value here and in the API.',
    )
  }
}

// Read per call rather than once at module load, for the same reason as SESSION_SECRET: the
// build imports this module without the runtime secrets. An invalid value already stopped the
// server at start (validateClientIpForwarding); should one get past that, requests go out
// unsigned — coarser, never wrong — instead of failing every page.
function forwardingConfig(): ForwardingConfig {
  try {
    return parseForwardingConfig()
  } catch {
    warnOnce(
      'invalid',
      'invalid CLIENT_IP_FORWARDING_SECRET or CLIENT_IP_PROXY_HOPS; not forwarding',
    )
    return { secret: undefined, hops: 1 }
  }
}

/**
 * The client's address as the trusted proxy chain recorded it: the entry `hops` from the right
 * of X-Forwarded-For. Everything to its left was written by the client and is never trusted.
 */
export function clientIpOf(forwardedFor: string | null, hops: number): string | null {
  if (!forwardedFor) return null
  const chain = forwardedFor
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean)
  const candidate = chain[chain.length - hops]
  if (!candidate || candidate.length > MAX_IP_LENGTH || isIP(candidate) === 0) return null
  return candidate
}

export function signClientIp(
  secret: string,
  input: { ip: string; method: string; url: string; nowMs?: number; nonce?: string },
): Record<string, string> {
  const timestamp = String(Math.floor((input.nowMs ?? Date.now()) / 1000))
  const nonce = input.nonce ?? randomBytes(16).toString('base64url')
  const canonical = [
    CANONICAL_PREFIX,
    timestamp,
    nonce,
    input.method.toUpperCase(),
    new URL(input.url).pathname,
    input.ip,
  ].join('\n')
  const signature = createHmac('sha256', secret).update(canonical, 'utf8').digest('base64url')
  return {
    [CLIENT_IP_HEADER]: input.ip,
    [CLIENT_IP_SIGNATURE_HEADER]: `${VERSION}.${timestamp}.${nonce}.${signature}`,
  }
}

// Null outside a request (a build, a background task): there is no end user to speak for.
// Next's own control-flow errors (a static render bailing out to dynamic) pass through.
async function incomingForwardedFor(): Promise<string | null | undefined> {
  try {
    return (await headers()).get('x-forwarded-for')
  } catch (error) {
    unstable_rethrow(error)
    warnOnce('no-request', 'called the API outside a request; signing it as an unknown caller')
    return undefined
  }
}

/**
 * The headers to add to a request to the API at `url`, for the person whose request this
 * server is handling. Empty only while the secret is unset; otherwise always signed, with
 * CLIENT_IP_UNKNOWN when the address is unusable, so the API can tell "this server, for nobody
 * in particular" from "someone calling it directly".
 */
export async function forwardedClientIpHeaders(
  url: string,
  method: string,
): Promise<Record<string, string>> {
  const { secret, hops } = forwardingConfig()
  if (!secret) return {}
  const forwardedFor = await incomingForwardedFor()
  let ip: string | null = null
  if (forwardedFor !== undefined) {
    ip = clientIpOf(forwardedFor, hops)
    if (!ip) {
      warnOnce(
        'no-address',
        'a request arrived without a usable X-Forwarded-For entry; is this server reachable without its proxy, or is CLIENT_IP_PROXY_HOPS wrong?',
      )
    }
  }
  return signClientIp(secret, { ip: ip ?? CLIENT_IP_UNKNOWN, method, url })
}
