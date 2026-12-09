import { redirect } from 'next/navigation'
import { ActivityPage } from '@/components/operator-analytics/ActivityPage'
import type { ActivitySearchParams } from '@/components/operator-analytics/ActivityPage'
import { requireSession } from '@/lib/dal'
import { canSee, loadOperatorAccess } from '@/lib/operator-analytics-access'

interface PageProps {
  searchParams: Promise<ActivitySearchParams>
}

export default async function MyActivityPage({ searchParams }: PageProps) {
  const session = await requireSession()
  if (session.user.role !== 'operator_staff' && session.user.role !== 'operator_admin') {
    redirect('/dashboard')
  }

  const params = await searchParams
  const access = await loadOperatorAccess(params.operatorId)
  if (!access || !canSee(access, 'myActivity')) redirect('/dashboard')

  return (
    <div className="pt-page">
      <ActivityPage
        scope="me"
        operatorId={access.operatorId}
        tabs={['performance', 'log']}
        params={params}
        basePath="/dashboard/me/activity"
      />
    </div>
  )
}
