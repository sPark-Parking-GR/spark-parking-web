import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import type { ReactNode } from 'react'
import { DashboardShell } from '@/components/DashboardShell'
import { PageTransitionReveal } from '@/components/PageTransitionReveal'
import { PlanGateProvider } from '@/components/PlanGate'
import { TrialBanner } from '@/components/TrialBanner'
import { isPlatformRole } from '@spark/types'
import { getSession, hasLapsedAdminWindow, isAuthenticated, isDashboardRole } from '@/lib/session'
import { requireLegalAcceptance } from '@/lib/legal-gate'
import { navForOperator, navForPlatformAdmin } from '@/lib/nav'
import { loadAccessOrNull, visibleAcrossOperators } from '@/lib/operator-analytics-access'
import { canAccessBilling } from '@/lib/system-flags-api'
import { loadOnboarding } from '@/lib/onboarding-api'
import { PATHNAME_HEADER, onboardingRedirect } from '@/lib/onboarding-gate'
import { loadPlanUsage } from '@/lib/plan-usage-api'
import { trialState } from '@/lib/trial-state'

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const session = await getSession('dashboard')

  if (!isAuthenticated(session) || !isDashboardRole(session.user.role)) {
    redirect('/login')
  }

  // navForPlatformAdmin merges /dashboard and /admin/* into one sidebar for this tier, so
  // this shell must not render as authenticated once the shorter-lived /admin cookie has
  // lapsed — otherwise the sidebar's /admin links look usable right up until they're
  // clicked. See hasLapsedAdminWindow for why this can't just re-check the real cookie.
  if (isPlatformRole(session.user.role) && hasLapsedAdminWindow(session)) {
    redirect('/login?error=expired')
  }

  await requireLegalAcceptance()

  const role = session.user.role
  const platform = isPlatformRole(role)
  const billingEnabled = await canAccessBilling(role)

  const [onboarding, planUsage, access] = platform
    ? [null, null, null]
    : await Promise.all([
        role === 'operator_admin' ? loadOnboarding() : null,
        loadPlanUsage(),
        loadAccessOrNull(),
      ])

  const target = onboardingRedirect({
    role,
    pathname: (await headers()).get(PATHNAME_HEADER),
    onboardingKnown: onboarding !== null,
    completedAt: onboarding?.completedAt ?? null,
  })
  if (target) redirect(target)

  // The sidebar is shared by every page and cannot see ?operatorId=, so it offers what any of the
  // caller's operators serves; each page then checks the operator it is actually showing.
  const items = platform
    ? navForPlatformAdmin(role)
    : navForOperator(role, billingEnabled, access ? visibleAcrossOperators(access) : undefined)

  return (
    <DashboardShell items={items} user={session.user} extras={<PageTransitionReveal />}>
      <PlanGateProvider billingEnabled={billingEnabled}>
        <div className="pt-page">
          <TrialBanner state={trialState(planUsage)} canManagePlan={role === 'operator_admin'} />
          {children}
        </div>
      </PlanGateProvider>
    </DashboardShell>
  )
}
