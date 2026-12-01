import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { hasPlatformPermission } from '@spark/types'
import { PageHeader } from '@/components/PageHeader'
import { EmptyState } from '@/components/EmptyState'
import { ErrorState } from '@/components/portal/ErrorState'
import { SearchInput } from '@/components/SearchInput'
import { UsersFilters } from '@/components/UsersFilters'
import { UsersTable } from '@/components/UsersTable'
import { Pagination } from '@/components/Pagination'
import { Toolbar } from '@/components/portal/Toolbar'
import { ApiError, AuthRequiredError } from '@/lib/api'
import { buildQuery, requireSession } from '@/lib/dal'
import { listUsers, IDENTITY_LIFECYCLE_STATUSES, IDENTITY_ROLES } from '@/lib/identity-api'
import type {
  IdentityLifecycleStatus,
  IdentityRole,
  IdentityUserListResponse,
} from '@/lib/identity-api'

const PAGE_SIZE = 20

interface PageProps {
  searchParams: Promise<{ q?: string; role?: string; lifecycleStatus?: string; skip?: string }>
}

function parseRole(value: string | undefined): IdentityRole | undefined {
  return IDENTITY_ROLES.includes(value as IdentityRole) ? (value as IdentityRole) : undefined
}

const DEFAULT_LIFECYCLE_STATUS: IdentityLifecycleStatus = 'ACTIVE'

function parseLifecycleStatus(value: string | undefined): IdentityLifecycleStatus | undefined {
  if (value === undefined) return DEFAULT_LIFECYCLE_STATUS
  if (value === 'ALL') return undefined
  return IDENTITY_LIFECYCLE_STATUSES.includes(value as IdentityLifecycleStatus)
    ? (value as IdentityLifecycleStatus)
    : DEFAULT_LIFECYCLE_STATUS
}

export default async function AdminUsersPage({ searchParams }: PageProps) {
  const session = await requireSession()
  if (!hasPlatformPermission(session.user.role, 'identity:user.read')) {
    redirect('/dashboard')
  }

  const t = await getTranslations('adminUsers')
  const tPortal = await getTranslations('portal')
  const params = await searchParams
  const q = params.q?.trim() ?? ''
  const role = parseRole(params.role)
  const lifecycleStatus = parseLifecycleStatus(params.lifecycleStatus)
  const skip = Math.max(0, parseInt(params.skip ?? '0', 10) || 0)

  let users: IdentityUserListResponse | null = null
  let loadFailed = false
  try {
    users = await listUsers({
      q: q || undefined,
      role,
      lifecycleStatus,
      skip,
      take: PAGE_SIZE,
    })
  } catch (err) {
    if (err instanceof AuthRequiredError) redirect('/login')
    if (err instanceof ApiError && err.status === 403) redirect('/login?error=restricted')
    loadFailed = true
  }

  const lifecycleStatusParam = params.lifecycleStatus ?? DEFAULT_LIFECYCLE_STATUS
  const buildHref = (nextSkip: number) =>
    buildQuery('/admin/users', { q, role, lifecycleStatus: lifecycleStatusParam, skip: nextSkip })

  const hasFilters = Boolean(q || role || params.lifecycleStatus)

  return (
    <div className="pt-page">
      <PageHeader title={t('title')} description={t('description')} />
      <Toolbar>
        <SearchInput placeholder={t('searchPlaceholder')} />
        <UsersFilters />
      </Toolbar>

      {loadFailed ? (
        <ErrorState variant="card" message={t('loadError')} />
      ) : users && users.items.length > 0 ? (
        <>
          <UsersTable items={users.items} />
          <Pagination
            skip={skip}
            take={PAGE_SIZE}
            total={users.total}
            buildHref={buildHref}
            sticky
          />
        </>
      ) : (
        <EmptyState
          title={t('empty.title')}
          message={hasFilters ? t('emptyFiltered') : t('empty.message')}
          action={
            hasFilters ? (
              <Link href="/admin/users" className="pt-btn pt-btn--sm">
                {tPortal('clearFilters')}
              </Link>
            ) : undefined
          }
        />
      )}
    </div>
  )
}
