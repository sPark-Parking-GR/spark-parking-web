import { redirect } from 'next/navigation'
import { ApiError, AuthRequiredError } from './api'

export type OperatorSectionLoad<T> = { ok: true; data: T } | { ok: false; error: unknown }

/**
 * One section's fetch, so a failure stays inside that section. Losing the session leaves the
 * page; a 403 means the plan stopped serving the section, so the page is no longer the caller's.
 */
export async function loadOperatorSection<T>(
  run: () => Promise<T>,
): Promise<OperatorSectionLoad<T>> {
  try {
    return { ok: true, data: await run() }
  } catch (err) {
    if (err instanceof AuthRequiredError) redirect('/login')
    if (err instanceof ApiError && err.status === 403) redirect('/dashboard')
    return { ok: false, error: err }
  }
}
