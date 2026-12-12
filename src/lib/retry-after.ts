const DEFAULT_RETRY_AFTER_SECONDS = 60

/** Seconds from a Retry-After header, falling back to a minute and never past `maxSeconds`. */
export function parseRetryAfter(header: string | null, maxSeconds: number): number {
  const seconds = header === null ? Number.NaN : Number.parseInt(header, 10)
  if (!Number.isFinite(seconds) || seconds < 1) return DEFAULT_RETRY_AFTER_SECONDS
  return Math.min(seconds, maxSeconds)
}
