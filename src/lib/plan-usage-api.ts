import { cache } from 'react'
import type { OperatorPlanUsage } from '@spark/types'
import { apiFetch } from './api'

/**
 * Not billing-flag gated, readable by staff too: the write paths enforce the plan whether or
 * not billing is on, so the pages need this answer to say so before a create is refused.
 * Cached per request because the shell, the banner and the page all ask.
 */
export const getPlanUsage = cache((): Promise<OperatorPlanUsage> =>
  apiFetch<OperatorPlanUsage>('/operators/me/plan-usage'),
)

export async function loadPlanUsage(): Promise<OperatorPlanUsage | null> {
  try {
    return await getPlanUsage()
  } catch {
    return null
  }
}
