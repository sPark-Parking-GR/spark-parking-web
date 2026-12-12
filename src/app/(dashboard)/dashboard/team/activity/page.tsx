import { redirect } from 'next/navigation'
import { ActivityPage } from '@/components/operator-analytics/ActivityPage'
import type { ActivitySearchParams } from '@/components/operator-analytics/ActivityPage'
import { requireSession } from '@/lib/dal'
import { canSee, loadOperatorAccess } from '@/lib/operator-analytics-access'
import type { TeamActivityTab } from '@/lib/operator-analytics-schema'

interface PageProps {
  searchParams: Promise<ActivitySearchParams>
}

export default async function TeamActivityPage({ searchParams }: PageProps) {
  const session = await requireSession()
  if (session.user.role !== 'operator_admin') redirect('/dashboard')

  const params = await searchParams
  const access = await loadOperatorAccess(params.operatorId)
  if (!access || access.memberRole !== 'ADMIN') redirect('/dashboard')

  const tabs: TeamActivityTab[] = [
    ...(canSee(access, 'teamPerformance') ? (['performance'] as const) : []),
    ...(canSee(access, 'teamAudit') ? (['log'] as const) : []),
  ]
  if (tabs.length === 0) redirect('/dashboard')

  return (
    <div className="pt-page">
      <ActivityPage
        scope="team"
        operatorId={access.operatorId}
        tabs={tabs}
        params={params}
        basePath="/dashboard/team/activity"
      />
    </div>
  )
}
