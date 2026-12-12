import { redirect } from 'next/navigation'
import type { AnalyticsSection, MyAnalyticsAccess } from '@spark/types'
import { ApiError, AuthRequiredError } from './api'
import { getMyAnalyticsAccess } from './operator-analytics-api'

export interface OperatorAccess {
  operatorId: string
  operatorName: string
  memberRole: 'ADMIN' | 'STAFF'
  visible: readonly AnalyticsSection[]
}

/** The operator named by `?operatorId=`, else the first one the caller belongs to. */
export function pickOperatorAccess(
  access: MyAnalyticsAccess,
  operatorId?: string,
): OperatorAccess | null {
  const chosen = access.operators.find((entry) => entry.operatorId === operatorId)
  return chosen ?? access.operators[0] ?? null
}

/** Sections any of the caller's operators serve: what a sidebar can offer without a selection. */
export function visibleAcrossOperators(access: MyAnalyticsAccess): AnalyticsSection[] {
  return [...new Set(access.operators.flatMap((entry) => entry.visible))]
}

export function canSee(
  access: Pick<OperatorAccess, 'visible'> | null,
  section: AnalyticsSection,
): boolean {
  return access?.visible.includes(section) ?? false
}

/**
 * The caller's access for a page that cannot render without it. Losing the session or the role
 * leaves the page; no membership at all means there is nothing to show, so the caller gets null.
 */
export async function loadOperatorAccess(operatorId?: string): Promise<OperatorAccess | null> {
  let access: MyAnalyticsAccess
  try {
    access = await getMyAnalyticsAccess()
  } catch (err) {
    if (err instanceof AuthRequiredError) redirect('/login')
    if (err instanceof ApiError && err.status === 403) redirect('/login?error=restricted')
    throw err
  }
  return pickOperatorAccess(access, operatorId)
}

/**
 * The same, for surfaces that only trim themselves by it (sidebar, overview cards): when it
 * cannot be read they stay as they were and the API's own refusal still decides.
 */
export async function loadAccessOrNull(): Promise<MyAnalyticsAccess | null> {
  try {
    return await getMyAnalyticsAccess()
  } catch (err) {
    if (err instanceof AuthRequiredError) redirect('/login')
    return null
  }
}
