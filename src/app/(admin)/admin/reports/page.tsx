import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { Flag } from 'lucide-react'
import { hasPlatformPermission } from '@spark/types'
import { EmptyState } from '@/components/EmptyState'
import { FacilityReportFilters } from '@/components/FacilityReportFilters'
import { FacilityReportsTable } from '@/components/FacilityReportsTable'
import { PageHeader } from '@/components/PageHeader'
import { Pagination } from '@/components/Pagination'
import { ErrorState } from '@/components/portal/ErrorState'
import { Toolbar } from '@/components/portal/Toolbar'
import { ApiError, AuthRequiredError } from '@/lib/api'
import { buildQuery, requireSession } from '@/lib/dal'
import { listFacilityReports } from '@/lib/facility-report-api'
import { FACILITY_REPORT_PAGE_SIZE, parseReportFilter } from '@/lib/facility-report-schema'
import type { FacilityReportList } from '@/lib/facility-report-schema'

interface PageProps {
  searchParams: Promise<{ skip?: string; status?: string }>
}

export default async function FacilityReportsPage({ searchParams }: PageProps) {
  const session = await requireSession()
  if (!session.user || !hasPlatformPermission(session.user.role, 'platform:tenant.read')) {
    redirect('/dashboard')
  }

  const t = await getTranslations('adminReports')
  const { skip: skipParam, status: statusParam } = await searchParams
  const skip = Math.max(0, parseInt(skipParam ?? '0', 10) || 0)
  const filter = parseReportFilter(statusParam)

  let list: FacilityReportList | null = null
  try {
    list = await listFacilityReports({
      skip,
      take: FACILITY_REPORT_PAGE_SIZE,
      status: filter === 'ALL' ? undefined : filter,
    })
  } catch (err) {
    if (err instanceof AuthRequiredError) redirect('/login')
    if (err instanceof ApiError && err.status === 403) redirect('/login?error=restricted')
  }

  const buildHref = (nextSkip: number) =>
    buildQuery('/admin/reports', {
      skip: nextSkip,
      status: filter === 'OPEN' ? undefined : filter,
    })

  return (
    <div className="pt-page">
      <PageHeader title={t('title')} description={t('description')} />
      <Toolbar>
        <FacilityReportFilters />
      </Toolbar>

      {!list ? (
        <ErrorState variant="card" message={t('loadError')} />
      ) : list.items.length === 0 ? (
        <EmptyState
          title={t('empty.title')}
          message={filter === 'OPEN' ? t('empty.open') : t('empty.filtered')}
          icon={Flag}
          action={
            filter === 'OPEN' ? undefined : (
              <Link href="/admin/reports" className="pt-btn pt-btn--sm">
                {t('showOpen')}
              </Link>
            )
          }
        />
      ) : (
        <>
          <FacilityReportsTable
            items={list.items}
            canReview={hasPlatformPermission(session.user.role, 'platform:tenant.write')}
          />
          <Pagination
            skip={skip}
            take={FACILITY_REPORT_PAGE_SIZE}
            total={list.total}
            buildHref={buildHref}
            sticky
          />
        </>
      )}
    </div>
  )
}
