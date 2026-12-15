import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { getDashboardFormatters } from '@/lib/get-dashboard-formatters'
import { Ban, Building2, CheckCircle2, Clock } from 'lucide-react'
import { hasPlatformPermission } from '@spark/types'
import { PageHeader } from '@/components/PageHeader'
import { EmptyState } from '@/components/EmptyState'
import { StatCard } from '@/components/StatCard'
import { ErrorState } from '@/components/portal/ErrorState'
import { OperatorsTable } from '@/components/OperatorsTable'
import { ApiError, AuthRequiredError } from '@/lib/api'
import { requireSession } from '@/lib/dal'
import { getOperators } from '@/lib/operator-api'
import type { OperatorSummary } from '@/lib/operator-actions'

export default async function AdminOperatorsPage() {
  const session = await requireSession()
  if (!hasPlatformPermission(session.user.role, 'platform:tenant.read')) {
    redirect('/dashboard')
  }
  const canWrite = hasPlatformPermission(session.user.role, 'platform:tenant.write')

  const t = await getTranslations('onboarding')
  const format = await getDashboardFormatters()

  let operators: OperatorSummary[] | null = null
  let loadFailed = false
  try {
    operators = await getOperators()
  } catch (err) {
    if (err instanceof AuthRequiredError) redirect('/login')
    if (err instanceof ApiError && err.status === 403) redirect('/login?error=restricted')
    loadFailed = true
  }

  const counts = {
    verified: operators?.filter((o) => o.status === 'VERIFIED').length ?? 0,
    pending: operators?.filter((o) => o.status === 'PENDING').length ?? 0,
    suspended: operators?.filter((o) => o.status === 'SUSPENDED').length ?? 0,
  }

  return (
    <div className="pt-page">
      <PageHeader
        title={t('operators.title')}
        description={t('operators.description')}
        count={operators?.length}
      />

      {loadFailed ? (
        <ErrorState variant="card" message={t('operators.loadError')} />
      ) : operators && operators.length > 0 ? (
        <>
          <div className="pt-kpis" data-count={4}>
            <StatCard
              label={t('operators.stats.total')}
              value={format.number(operators.length)}
              icon={Building2}
              tone="blue"
              index={0}
            />
            <StatCard
              label={t('operators.stats.verified')}
              value={format.number(counts.verified)}
              icon={CheckCircle2}
              tone="good"
              index={1}
            />
            <StatCard
              label={t('operators.stats.pending')}
              value={format.number(counts.pending)}
              icon={Clock}
              tone="warn"
              index={2}
            />
            <StatCard
              label={t('operators.stats.suspended')}
              value={format.number(counts.suspended)}
              icon={Ban}
              tone="bad"
              index={3}
            />
          </div>
          <OperatorsTable items={operators} canWrite={canWrite} />
        </>
      ) : (
        <EmptyState
          title={t('operators.empty.title')}
          message={t('operators.empty.message')}
          action={
            canWrite ? (
              <Link href="/admin/onboarding" className="pt-btn pt-btn--pri pt-btn--sm">
                {t('empty.action')}
              </Link>
            ) : undefined
          }
        />
      )}
    </div>
  )
}
