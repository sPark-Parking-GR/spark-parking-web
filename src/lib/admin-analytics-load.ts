import { redirect } from 'next/navigation'
import { ApiError, AuthRequiredError } from './api'
import type { ResolvedRange } from './date-range'
import type { AdminAnalyticsRange } from './admin-analytics-schema'

export type AnalyticsLoad<T> = { ok: true; data: T } | { ok: false; error: unknown }

/**
 * Runs one analytics fetch so a failure stays inside its own section. Session loss and a
 * revoked role still leave the page, as everywhere else in the admin area.
 */
export async function loadAnalytics<T>(run: () => Promise<T>): Promise<AnalyticsLoad<T>> {
  try {
    return { ok: true, data: await run() }
  } catch (err) {
    if (err instanceof AuthRequiredError) redirect('/login')
    if (err instanceof ApiError && err.status === 403) redirect('/login?error=restricted')
    return { ok: false, error: err }
  }
}

export function rangeParams({ from, to }: ResolvedRange): AdminAnalyticsRange {
  return { from: from.toISOString(), to: to.toISOString() }
}
