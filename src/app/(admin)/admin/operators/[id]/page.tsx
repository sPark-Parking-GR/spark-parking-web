import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import {
  Archive,
  ArchiveRestore,
  Building2,
  Check,
  Clock,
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
import { LifecycleActionButton } from '@/components/LifecycleActionButton'
import { OperatorMembersTable } from '@/components/OperatorMembersTable'
import { OperatorSubscriptionPanel } from '@/components/OperatorSubscriptionPanel'
import { DataTable } from '@/components/portal/DataTable'
import { StateBlock } from '@/components/portal/StateBlock'
import { StatusPill } from '@/components/portal/StatusPill'
import { TableCard } from '@/components/portal/TableCard'
import type { Tone } from '@/components/portal/tone'
import { ApiError, AuthRequiredError } from '@/lib/api'
import { requireSession } from '@/lib/dal'
import { getOperatorDetail } from '@/lib/operator-api'
import { getOperatorBillingAction } from '@/lib/operator-plan-actions'
import { initialsOf } from '@/lib/shell-account'
import type {
  OperatorDetail,
  OperatorLifecycleStatus,
  OperatorStatus,
} from '@/lib/operator-actions'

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

  const billing = await billingPromise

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
        </div>
      </div>
    </div>
  )
}
