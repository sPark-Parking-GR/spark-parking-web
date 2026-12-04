'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { ApiError, AuthRequiredError } from './api'
import { markAlertRead, markAllAlertsRead } from './insights-api'
import { insightsIdSchema } from './insights-schema'
import { getActiveSession } from './session'

export type InsightsErrorKey =
  'errors.forbidden' | 'errors.notFound' | 'errors.rateLimited' | 'errors.genericError'

export type InsightsActionResult = { ok: true } | { ok: false; errorKey: InsightsErrorKey }

function failure(errorKey: InsightsErrorKey): InsightsActionResult {
  return { ok: false, errorKey }
}

function mapError(err: unknown): InsightsActionResult {
  if (err instanceof AuthRequiredError) redirect('/login')
  if (err instanceof ApiError) {
    if (err.status === 403) return failure('errors.forbidden')
    if (err.status === 404) return failure('errors.notFound')
    if (err.status === 429) return failure('errors.rateLimited')
  }
  return failure('errors.genericError')
}

async function isOperatorUser(): Promise<boolean> {
  const session = await getActiveSession()
  const role = session.user?.role
  return role === 'operator_admin' || role === 'operator_staff'
}

// The bell sits in the shell layout and the home card shows alerts too, so a read
// has to refresh every dashboard route, not just the insights page.
function refreshAlerts(): void {
  revalidatePath('/dashboard', 'layout')
}

export async function markAlertReadAction(alertId: string): Promise<InsightsActionResult> {
  if (!(await isOperatorUser())) return failure('errors.forbidden')
  const id = insightsIdSchema.safeParse(alertId)
  if (!id.success) return failure('errors.notFound')

  try {
    await markAlertRead(id.data)
  } catch (err) {
    return mapError(err)
  }
  refreshAlerts()
  return { ok: true }
}

export async function markAllAlertsReadAction(): Promise<InsightsActionResult> {
  if (!(await isOperatorUser())) return failure('errors.forbidden')

  try {
    await markAllAlertsRead()
  } catch (err) {
    return mapError(err)
  }
  refreshAlerts()
  return { ok: true }
}
