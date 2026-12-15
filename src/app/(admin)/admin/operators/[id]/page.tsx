import Link from 'next/link'
import type { ReactNode } from 'react'
import { notFound, redirect } from 'next/navigation'
import {
  Archive,
  ArchiveRestore,
  BadgeCheck,
  Building2,
  Check,
  Clock,
  History,
  ParkingSquare,
  ShieldCheck,
  ShieldOff,
  Tags,
  Trash2,
  TriangleAlert,
  Users,
  X,
} from 'lucide-react'
import { getTranslations } from 'next-intl/server'
import { getDashboardFormatters } from '@/lib/get-dashboard-formatters'
import { hasPlatformPermission } from '@spark/types'
import { PageHeader } from '@/components/PageHeader'
import { SuspendOperatorButton } from '@/components/SuspendOperatorButton'
import { ReactivateOperatorButton } from '@/components/ReactivateOperatorButton'
import { VerifyOperatorButton } from '@/components/VerifyOperatorButton'
import { AuditEntryList } from '@/components/AuditEntryList'
import { OperatorActivityKpis } from '@/components/OperatorActivityKpis'
import { OperatorAlertsTable } from '@/components/OperatorAlertsTable'
import { OperatorInvitesTable } from '@/components/OperatorInvitesTable'
import { LifecycleActionButton } from '@/components/LifecycleActionButton'
import { OperatorMembersTable } from '@/components/OperatorMembersTable'
import { OperatorSubscriptionPanel } from '@/components/OperatorSubscriptionPanel'
import { CardHead } from '@/components/portal/Card'
import { DataTable } from '@/components/portal/DataTable'
import { StateBlock } from '@/components/portal/StateBlock'
import { StatusPill } from '@/components/portal/StatusPill'
import { TableCard } from '@/components/portal/TableCard'
import type { Tone } from '@/components/portal/tone'
import { ApiError, AuthRequiredError } from '@/lib/api'
import { listAuditLog, type AuditLogItem } from '@/lib/audit-api'
import { buildQuery } from '@/lib/dal'
import { requireSession } from '@/lib/dal'
import { getOperatorDetail } from '@/lib/operator-api'
import { getOperatorBillingAction } from '@/lib/operator-plan-actions'
import { initialsOf } from '@/lib/shell-account'
import type {
  OperatorDetail,
  OperatorLifecycleStatus,
  OperatorStatus,
} from '@/lib/operator-actions'

const RECENT_ACTIVITY_LIMIT = 8

/** Operator-written text, so only an http(s) URL becomes a link; anything else stays plain. */
function safeWebsite(value: string | null): boolean {
  if (!value) return false
  try {
    const { protocol } = new URL(value)
    return protocol === 'https:' || protocol === 'http:'
  } catch {
    return false
  }
}

// Null hides the card: the trail is context on this page, not a reason to fail it.
async function loadRecentActivity(operatorId: string): Promise<AuditLogItem[] | null> {
  try {
    const { items } = await listAuditLog({ operatorId, take: RECENT_ACTIVITY_LIMIT })
    return items
  } catch (err) {
    if (err instanceof AuthRequiredError) redirect('/login')
    return null
  }
}

interface PageProps {
  params: Promise<{ id: string }>
}

const OPERATOR_STATUS_TONE: Record<OperatorStatus, Tone> = {
  PENDING: 'warn',
  VERIFIED: 'good',
  SUSPENDED: 'bad',
}

const OPERATOR_STATUS_ICON: Record<OperatorStatus, typeof Check> = {
  PENDING: Clock,
  VERIFIED: Check,
  SUSPENDED: X,
}

const LIFECYCLE_TONE: Record<OperatorLifecycleStatus, Tone> = {
  ACTIVE: 'good',
  ARCHIVED: 'neutral',
  TOMBSTONED: 'bad',
  PURGED: 'neutral',
}

export default async function AdminOperatorDetailPage({ params }: PageProps) {
  const session = await requireSession()
  if (!hasPlatformPermission(session.user.role, 'platform:tenant.read')) {
    redirect('/dashboard')
  }
  const canWrite = hasPlatformPermission(session.user.role, 'platform:tenant.write')
  const canPurge = hasPlatformPermission(session.user.role, 'platform:tenant.purge')
  const canGrantRoles = hasPlatformPermission(session.user.role, 'platform:role.grant')
  const canManageBilling = hasPlatformPermission(session.user.role, 'platform:billing.manage')

  const { id } = await params

  // Kicked off before the operator await below so it resolves concurrently rather than
  // adding a serial round trip; the action swallows 403/404 to null, so the panel is
  // simply absent when billing is unreadable instead of failing the whole page.
  const billingPromise = canManageBilling ? getOperatorBillingAction(id) : Promise.resolve(null)
  const auditPromise = loadRecentActivity(id)

  const [t, tOnboarding, tFacilities, tTariffs, tAdminLifecycle, format] = await Promise.all([
    getTranslations('onboarding.detail'),
    getTranslations('onboarding'),
    getTranslations('facilities'),
    getTranslations('tariffs'),
    getTranslations('adminLifecycle'),
    getDashboardFormatters(),
  ])

  let operator: OperatorDetail | null = null
  try {
    operator = await getOperatorDetail(id)
  } catch (err) {
    if (err instanceof AuthRequiredError) redirect('/login')
    if (err instanceof ApiError && err.status === 404) notFound()
    if (err instanceof ApiError && err.status === 403) redirect('/login?error=restricted')
  }

  const [billing, recentActivity] = await Promise.all([billingPromise, auditPromise])

  const crumbs = (current: string) =>
    [{ label: t('crumb'), href: '/admin/operators' }, { label: current }] as const

  if (!operator) {
    return (
      <div className="pt-page">
        <PageHeader title={t('title')} crumbs={crumbs(t('title'))} />
        <StateBlock
          tone="error"
          variant="card"
          icon={<TriangleAlert size={26} strokeWidth={1.8} />}
          title={t('loadError')}
        />
      </div>
    )
  }

  const StatusIcon = OPERATOR_STATUS_ICON[operator.status]
  const day = (iso: string) =>
    format.dateTime(new Date(iso), { day: '2-digit', month: 'short', year: 'numeric' })
  const profileRows: Array<{ label: string; value: ReactNode; mono?: boolean }> = [
    { label: t('profile.legalName'), value: operator.legalName ?? '—' },
    { label: t('profile.taxId'), value: operator.taxId ?? '—', mono: Boolean(operator.taxId) },
    { label: t('profile.phone'), value: operator.profile.phone ?? '—' },
    {
      label: t('profile.website'),
      value: safeWebsite(operator.profile.website) ? (
        <a href={operator.profile.website!} target="_blank" rel="noopener noreferrer nofollow">
          {operator.profile.website}
        </a>
      ) : (
        (operator.profile.website ?? '—')
      ),
    },
    { label: t('profile.billingAddress'), value: operator.profile.billingAddress ?? '—' },
    {
      label: t('profile.verifiedAt'),
      value: operator.verifiedAt ? day(operator.verifiedAt) : '—',
    },
    {
      label: t('profile.onboardingCompletedAt'),
      value: operator.profile.onboardingCompletedAt
        ? day(operator.profile.onboardingCompletedAt)
        : '—',
    },
    ...(operator.lifecycleStatus !== 'ACTIVE'
      ? [
          {
            label: t('profile.lifecycleChangedAt'),
            value: operator.profile.lifecycleChangedAt
              ? day(operator.profile.lifecycleChangedAt)
              : '—',
          },
          { label: t('profile.lifecycleReason'), value: operator.profile.lifecycleReason ?? '—' },
          {
            label: t('profile.purgeAfter'),
            value: operator.profile.purgeAfter ? day(operator.profile.purgeAfter) : '—',
          },
        ]
      : []),
  ]

  return (
    <div className="pt-page">
      <PageHeader
        crumbs={crumbs(operator.name)}
        title={operator.name}
        titleAccessory={
          <StatusPill
            tone={OPERATOR_STATUS_TONE[operator.status]}
            icon={<StatusIcon size={13} strokeWidth={2.4} />}
          >
            {tOnboarding(`operatorStatus.${operator.status.toLowerCase()}`)}
          </StatusPill>
        }
        actions={
          canWrite || canPurge ? (
            <>
              {canWrite && operator.status === 'VERIFIED' ? (
                <SuspendOperatorButton
                  id={operator.id}
                  size="md"
                  icon={<ShieldOff size={16} strokeWidth={1.8} aria-hidden="true" />}
                />
              ) : null}
              {canWrite && operator.status === 'PENDING' ? (
                <VerifyOperatorButton
                  id={operator.id}
                  size="md"
                  icon={<BadgeCheck size={16} strokeWidth={1.8} aria-hidden="true" />}
                />
              ) : null}
              {canWrite && operator.status === 'SUSPENDED' ? (
                <ReactivateOperatorButton
                  id={operator.id}
                  size="md"
                  icon={<ShieldCheck size={16} strokeWidth={1.8} aria-hidden="true" />}
                />
              ) : null}
              {canWrite && operator.lifecycleStatus === 'ACTIVE' ? (
                <LifecycleActionButton
                  resourceType="operator"
                  resourceId={operator.id}
                  resourceLabel={operator.name}
                  action="archive"
                  size="md"
                  icon={<Archive size={16} strokeWidth={1.8} aria-hidden="true" />}
                />
              ) : null}
              {canWrite &&
              (operator.lifecycleStatus === 'ARCHIVED' ||
                operator.lifecycleStatus === 'TOMBSTONED') ? (
                <LifecycleActionButton
                  resourceType="operator"
                  resourceId={operator.id}
                  resourceLabel={operator.name}
                  action="restore"
                  size="md"
                  icon={<ArchiveRestore size={16} strokeWidth={1.8} aria-hidden="true" />}
                />
              ) : null}
              {canPurge &&
              (operator.lifecycleStatus === 'ACTIVE' || operator.lifecycleStatus === 'ARCHIVED') ? (
                <LifecycleActionButton
                  resourceType="operator"
                  resourceId={operator.id}
                  resourceLabel={operator.name}
                  action="tombstone"
                  size="md"
                  icon={<Trash2 size={16} strokeWidth={1.8} aria-hidden="true" />}
                />
              ) : null}
            </>
          ) : undefined
        }
      />

      <div className="pt-split">
        <div className="pt-sticky">
          <aside className="pt-card pt-idc pt-rise" aria-label={t('identity.title')}>
            <div className="pt-idc__cover" aria-hidden="true" />
            <div className="pt-idc__in">
              <span className="pt-avatar" aria-hidden="true">
                {initialsOf(operator.name)}
              </span>
              <div className="pt-idc__text">
                <b>{operator.name}</b>
                <small>{t('title')}</small>
              </div>
            </div>
            <dl className="pt-kv">
              <div className="pt-kv__item">
                <dt>{t('status.business')}</dt>
                <dd>
                  <StatusPill
                    tone={OPERATOR_STATUS_TONE[operator.status]}
                    icon={<StatusIcon size={13} strokeWidth={2.4} />}
                    size="sm"
                  >
                    {tOnboarding(`operatorStatus.${operator.status.toLowerCase()}`)}
                  </StatusPill>
                </dd>
              </div>
              <div className="pt-kv__item">
                <dt>{t('status.lifecycle')}</dt>
                <dd>
                  <StatusPill tone={LIFECYCLE_TONE[operator.lifecycleStatus]} size="sm">
                    {operator.lifecycleStatus === 'ACTIVE'
                      ? t('status.active')
                      : tAdminLifecycle(`status.${operator.lifecycleStatus}`)}
                  </StatusPill>
                </dd>
              </div>
              {profileRows.map((row) => (
                <div key={row.label} className="pt-kv__item">
                  <dt>{row.label}</dt>
                  <dd className={row.mono ? 'pt-mono' : undefined}>{row.value}</dd>
                </div>
              ))}
              <div className="pt-kv__item">
                <dt>{t('identity.fields.facilities')}</dt>
                <dd className="pt-num">{operator.facilityCount}</dd>
              </div>
              <div className="pt-kv__item">
                <dt>{t('identity.fields.members')}</dt>
                <dd className="pt-num">{operator.memberCount}</dd>
              </div>
              <div className="pt-kv__item">
                <dt>{t('identity.fields.created')}</dt>
                <dd>
                  {format.dateTime(new Date(operator.createdAt), {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  })}
                </dd>
              </div>
              <div className="pt-kv__item">
                <dt>{t('identity.fields.id')}</dt>
                <dd className="pt-mono">{operator.id}</dd>
              </div>
            </dl>
          </aside>
        </div>

        <div className="pt-col">
          <OperatorActivityKpis operator={operator} />

          <DataTable
            id="operator-facilities"
            title={t('facilities.title')}
            icon={<ParkingSquare size={20} strokeWidth={1.8} />}
            tone="blue"
            rows={operator.facilities}
            rowKey={(f) => f.id}
            empty={{
              icon: <Building2 size={26} strokeWidth={1.8} />,
              title: t('facilities.empty'),
            }}
            columns={[
              {
                id: 'name',
                header: tFacilities('table.name'),
                kind: 'primary',
                cell: (f) => (
                  <>
                    <Link href={`/admin/facilities/${f.id}`}>{f.name}</Link>
                    <span className="pt-cell-sub">{f.address}</span>
                  </>
                ),
              },
              {
                id: 'status',
                header: tFacilities('table.status'),
                cell: (f) =>
                  f.isActive ? (
                    <StatusPill tone="good" size="sm">
                      {tFacilities('status.active')}
                    </StatusPill>
                  ) : (
                    <StatusPill tone="neutral" size="sm">
                      {tFacilities('status.inactive')}
                    </StatusPill>
                  ),
              },
              {
                id: 'published',
                header: tFacilities('table.published'),
                cell: (f) =>
                  f.isPublished ? (
                    <StatusPill tone="good" size="sm">
                      {tFacilities('status.published')}
                    </StatusPill>
                  ) : (
                    <StatusPill tone="warn" size="sm">
                      {tFacilities('status.unpublished')}
                    </StatusPill>
                  ),
              },
            ]}
          />

          <DataTable
            id="operator-plans"
            title={t('plans.title')}
            icon={<Tags size={20} strokeWidth={1.8} />}
            tone="violet"
            rows={operator.plans}
            rowKey={(p) => p.id}
            empty={{
              icon: <Tags size={26} strokeWidth={1.8} />,
              title: t('plans.empty'),
            }}
            columns={[
              {
                id: 'name',
                header: tTariffs('table.name'),
                kind: 'primary',
                cell: (p) => (
                  <>
                    <Link href={`/dashboard/tariffs/${p.id}`}>{p.name}</Link>
                    {p.isDefault ? (
                      <StatusPill tone="neutral" size="sm">
                        {tTariffs('table.default')}
                      </StatusPill>
                    ) : null}
                  </>
                ),
              },
              {
                id: 'status',
                header: tTariffs('table.status'),
                cell: (p) =>
                  p.isActive ? (
                    <StatusPill tone="good" size="sm">
                      {tTariffs('table.active')}
                    </StatusPill>
                  ) : (
                    <StatusPill tone="neutral" size="sm">
                      {tTariffs('table.inactive')}
                    </StatusPill>
                  ),
              },
            ]}
          />

          <OperatorAlertsTable alerts={operator.openAlerts} />

          {billing ? (
            <OperatorSubscriptionPanel
              operatorId={operator.id}
              subscription={billing.subscription}
              plans={billing.plans}
            />
          ) : null}

          <TableCard
            title={t('members.title')}
            titleId="operator-members"
            icon={<Users size={20} strokeWidth={1.8} />}
            tone="cyan"
          >
            {operator.members.length === 0 ? (
              <StateBlock icon={<Users size={26} strokeWidth={1.8} />} title={t('members.empty')} />
            ) : (
              <OperatorMembersTable
                operatorId={operator.id}
                operatorStatus={operator.status}
                members={operator.members}
                canGrantRoles={canGrantRoles}
                currentUserId={session.user.id}
              />
            )}
          </TableCard>

          {operator.invites ? (
            <OperatorInvitesTable invites={operator.invites} canManage={canGrantRoles} />
          ) : null}

          {recentActivity ? (
            <AuditEntryList
              index={1}
              items={recentActivity}
              label={t('recentActivity.title')}
              emptyTitle={t('recentActivity.empty')}
              entryHref={(entryId) =>
                buildQuery('/admin/audit', { operatorId: operator.id, entry: entryId })
              }
              header={
                <CardHead
                  flat
                  title={t('recentActivity.title')}
                  icon={<History size={20} strokeWidth={1.8} />}
                  tone="cyan"
                  actions={
                    <Link
                      className="pt-btn pt-btn--sm"
                      href={buildQuery('/admin/audit', { operatorId: operator.id })}
                    >
                      {t('recentActivity.viewAll')}
                    </Link>
                  }
                />
              }
            />
          ) : null}
        </div>
      </div>
    </div>
  )
}
