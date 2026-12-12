import Link from 'next/link'
import { redirect } from 'next/navigation'
import {
  Activity,
  Building2,
  Check,
  Clock,
  History,
  IdCard,
  LogOut,
  ShieldCheck,
  ShieldOff,
  ShieldPlus,
  TriangleAlert,
  UserRoundCog,
  X,
} from 'lucide-react'
import { getTranslations } from 'next-intl/server'
import { getDashboardFormatters } from '@/lib/get-dashboard-formatters'
import { hasPlatformPermission } from '@spark/types'
import { PageHeader } from '@/components/PageHeader'
import { SuspendUserButton } from '@/components/SuspendUserButton'
import { RestoreUserButton } from '@/components/RestoreUserButton'
import { RevokeUserSessionsButton } from '@/components/RevokeUserSessionsButton'
import { ResetUserMfaButton } from '@/components/ResetUserMfaButton'
import { AssignUserRoleButton } from '@/components/AssignUserRoleButton'
import { DemoteUserButton } from '@/components/DemoteUserButton'
import { ApproveUserDemotionButton } from '@/components/ApproveUserDemotionButton'
import { RejectUserDemotionButton } from '@/components/RejectUserDemotionButton'
import { DriverSubscriptionPanel } from '@/components/DriverSubscriptionPanel'
import { Card, CardHead } from '@/components/portal/Card'
import { DataTable } from '@/components/portal/DataTable'
import { KeyValueGrid } from '@/components/portal/KeyValueGrid'
import { Notice } from '@/components/portal/Notice'
import { StateBlock } from '@/components/portal/StateBlock'
import { StatusPill } from '@/components/portal/StatusPill'
import type { Tone } from '@/components/portal/tone'
import { ApiError, AuthRequiredError } from '@/lib/api'
import { requireSession } from '@/lib/dal'
import { getUserDetail, listUserApprovals } from '@/lib/identity-api'
import type { IdentityLifecycleStatus, IdentityRole, IdentityUserDetail } from '@/lib/identity-api'
import { getDriverSubscription, listDriverPlans } from '@/lib/driver-plan-api'
import type { DriverSubscriptionDetail } from '@/lib/driver-plan-types'
import type { DriverPlanOption } from '@/components/DriverSubscriptionPanel'
import { actionLabel, actionTone, formatRelativeTime } from '@/lib/audit-format'
import type { AuditTone } from '@/lib/audit-format'
import { initialsOf } from '@/lib/shell-account'

interface PageProps {
  params: Promise<{ id: string }>
}

const ROLE_TONE: Record<IdentityRole, Tone> = {
  USER: 'neutral',
  OPERATOR_STAFF: 'pri',
  OPERATOR_ADMIN: 'pri',
  PLATFORM_ADMIN: 'violet',
  SUPER_ADMIN: 'violet',
}

const LIFECYCLE_TONE: Record<IdentityLifecycleStatus, Tone> = {
  ACTIVE: 'good',
  ARCHIVED: 'bad',
  TOMBSTONED: 'bad',
  PURGED: 'neutral',
}

const LIFECYCLE_ICON: Record<IdentityLifecycleStatus, typeof Check> = {
  ACTIVE: Check,
  ARCHIVED: X,
  TOMBSTONED: Clock,
  PURGED: X,
}

const AUDIT_TONE: Record<AuditTone, Tone> = {
  primary: 'pri',
  success: 'good',
  warning: 'warn',
  danger: 'bad',
}

export default async function AdminUserDetailPage({ params }: PageProps) {
  const session = await requireSession()
  if (!hasPlatformPermission(session.user.role, 'identity:user.read')) {
    redirect('/dashboard')
  }
  const canWriteLifecycle = hasPlatformPermission(session.user.role, 'identity:user.lifecycle')
  const canAssignRole = hasPlatformPermission(session.user.role, 'identity:role.assign')
  const canResetMfa = hasPlatformPermission(session.user.role, 'identity:user.mfa_reset')
  const canManageBilling = hasPlatformPermission(session.user.role, 'platform:billing.manage')

  const { id } = await params
  const [t, tRole, tStatus, tAudit, tMemberRole, format] = await Promise.all([
    getTranslations('adminUsers.detail'),
    getTranslations('adminUsers.role'),
    getTranslations('adminUsers.status'),
    getTranslations('insights.audit'),
    getTranslations('onboarding.detail.members.roleOptions'),
    getDashboardFormatters(),
  ])

  let user: IdentityUserDetail | null = null
  let notFound = false
  try {
    user = await getUserDetail(id)
  } catch (err) {
    if (err instanceof AuthRequiredError) redirect('/login')
    if (err instanceof ApiError && err.status === 403) redirect('/login?error=restricted')
    if (err instanceof ApiError && err.status === 404) notFound = true
  }

  let pendingApproval: Awaited<ReturnType<typeof listUserApprovals>>['items'][number] | null = null
  if (user && canAssignRole && user.role === 'SUPER_ADMIN') {
    try {
      const approvals = await listUserApprovals()
      pendingApproval = approvals.items.find((a) => a.resourceId === user!.id) ?? null
    } catch {
      pendingApproval = null
    }
  }

  // Only a plain rider can hold a driver subscription; operator staff and administrators
  // are billed through the operator catalog, so the panel is absent rather than empty.
  let driverSubscription: DriverSubscriptionDetail | null = null
  let driverPlans: DriverPlanOption[] = []
  if (user && canManageBilling && user.role === 'USER' && !user.anonymisedAt) {
    try {
      const [detail, plans] = await Promise.all([getDriverSubscription(user.id), listDriverPlans()])
      driverSubscription = detail
      driverPlans = plans.map((plan) => ({
        id: plan.id,
        code: plan.code,
        name: plan.name,
        priceCents: plan.priceCents,
        currency: plan.currency,
      }))
    } catch {
      driverSubscription = null
    }
  }

  const isSelf = user ? session.user.id === user.id : false
  const crumbs = (current: string) =>
    [{ label: t('crumb'), href: '/admin/users' }, { label: current }] as const

  if (!user) {
    return (
      <div className="pt-page">
        <PageHeader title={t('title')} crumbs={crumbs(t('title'))} />
        <StateBlock
          tone="error"
          variant="card"
          icon={<TriangleAlert size={26} strokeWidth={1.8} />}
          title={notFound ? t('notFound') : t('loadError')}
        />
      </div>
    )
  }

  const dateTime = (iso: string) =>
    format.dateTime(new Date(iso), {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  const none = t('lifecycle.none')
  const LifecycleIcon = LIFECYCLE_ICON[user.lifecycleStatus]
  const name = user.displayName ?? user.email

  return (
    <div className="pt-page">
      <PageHeader
        crumbs={crumbs(name)}
        title={name}
        titleAccessory={
          <StatusPill
            tone={LIFECYCLE_TONE[user.lifecycleStatus]}
            icon={<LifecycleIcon size={13} strokeWidth={2.4} />}
          >
            {tStatus(user.lifecycleStatus)}
          </StatusPill>
        }
        actions={
          canWriteLifecycle && user.role !== 'SUPER_ADMIN' && !user.anonymisedAt ? (
            <>
              {user.lifecycleStatus === 'ACTIVE' ? (
                <SuspendUserButton
                  id={user.id}
                  size="md"
                  icon={<ShieldOff size={16} strokeWidth={1.8} aria-hidden="true" />}
                />
              ) : null}
              {user.lifecycleStatus === 'ARCHIVED' || user.lifecycleStatus === 'TOMBSTONED' ? (
                <RestoreUserButton
                  id={user.id}
                  size="md"
                  icon={<ShieldCheck size={16} strokeWidth={1.8} aria-hidden="true" />}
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
                {initialsOf(name)}
              </span>
              <div className="pt-idc__text">
                <b>{name}</b>
                {user.displayName ? <small>{user.email}</small> : null}
                {user.anonymisedAt ? (
                  <StatusPill tone="neutral">{t('lifecycle.anonymisedBadge')}</StatusPill>
                ) : null}
              </div>
            </div>
            <dl className="pt-kv">
              <div className="pt-kv__item">
                <dt>{t('lifecycle.status')}</dt>
                <dd>
                  <StatusPill tone={LIFECYCLE_TONE[user.lifecycleStatus]} size="sm">
                    {tStatus(user.lifecycleStatus)}
                  </StatusPill>
                </dd>
              </div>
              <div className="pt-kv__item">
                <dt>{t('role.current')}</dt>
                <dd>
                  <StatusPill tone={ROLE_TONE[user.role]} size="sm">
                    {tRole(user.role)}
                  </StatusPill>
                </dd>
              </div>
            </dl>
          </aside>
        </div>

        <div className="pt-col">
          {user.anonymisedAt ? (
            <Notice tone="bad" role="status">
              {t('lifecycle.anonymisedNote')}
            </Notice>
          ) : null}

          <Card labelledBy="user-identity">
            <CardHead
              titleId="user-identity"
              icon={<IdCard size={20} strokeWidth={1.8} />}
              tone="blue"
              title={t('identity.title')}
            />
            <div className="pt-cbody">
              <KeyValueGrid
                columns={2}
                items={[
                  {
                    label: t('identity.fields.id'),
                    value: <span className="pt-mono">{user.id}</span>,
                  },
                  { label: t('identity.fields.email'), value: user.email },
                  {
                    label: t('identity.fields.displayName'),
                    value: user.displayName ?? t('identity.noDisplayName'),
                  },
                  {
                    label: t('identity.fields.emailVerified'),
                    value: user.emailVerified ? t('identity.verified') : t('identity.unverified'),
                  },
                  { label: t('identity.fields.created'), value: dateTime(user.createdAt) },
                  { label: t('identity.fields.updated'), value: dateTime(user.updatedAt) },
                  {
                    label: t('identity.fields.sessionsValidFrom'),
                    value: user.sessionsValidFrom ? dateTime(user.sessionsValidFrom) : none,
                  },
                  {
                    label: t('identity.fields.mfa'),
                    value:
                      user.mfa.enabled && user.mfa.enabledAt
                        ? t('mfa.on', { date: dateTime(user.mfa.enabledAt) })
                        : user.mfa.enrollmentRequired
                          ? t('mfa.resetPending')
                          : t('mfa.off'),
                  },
                ]}
              />
            </div>
          </Card>

          {canWriteLifecycle && !isSelf && !user.anonymisedAt ? (
            <Card labelledBy="user-sessions">
              <CardHead
                titleId="user-sessions"
                icon={<LogOut size={20} strokeWidth={1.8} />}
                tone="amber"
                title={t('sessions.title')}
              />
              <div className="pt-cbody pt-stack">
                <p className="pt-muted">{t('sessions.explain')}</p>
                <div className="pt-cluster">
                  <RevokeUserSessionsButton id={user.id} email={user.email} />
                </div>
              </div>
            </Card>
          ) : null}

          {canResetMfa && user.mfa.enabled && !user.anonymisedAt ? (
            <Card labelledBy="user-mfa">
              <CardHead
                titleId="user-mfa"
                icon={<ShieldPlus size={20} strokeWidth={1.8} />}
                tone="amber"
                title={t('mfa.title')}
              />
              <div className="pt-cbody pt-stack">
                <p className="pt-muted">{t('mfa.explain')}</p>
                {isSelf ? (
                  <Notice tone="info">{t('mfa.selfNote')}</Notice>
                ) : (
                  <div className="pt-cluster">
                    <ResetUserMfaButton id={user.id} email={user.email} />
                  </div>
                )}
              </div>
            </Card>
          ) : null}

          <Card labelledBy="user-lifecycle">
            <CardHead
              titleId="user-lifecycle"
              icon={<History size={20} strokeWidth={1.8} />}
              tone="amber"
              title={t('lifecycle.title')}
            />
            <div className="pt-cbody">
              <KeyValueGrid
                columns={2}
                items={[
                  {
                    label: t('lifecycle.changedAt'),
                    value: user.lifecycleChangedAt ? dateTime(user.lifecycleChangedAt) : none,
                  },
                  {
                    label: t('lifecycle.changedBy'),
                    value: <span className="pt-mono">{user.lifecycleChangedBy ?? none}</span>,
                  },
                  { label: t('lifecycle.reason'), value: user.lifecycleReason ?? none },
                  {
                    label: t('lifecycle.purgeAfter'),
                    value: user.purgeAfter ? dateTime(user.purgeAfter) : none,
                  },
                ]}
              />
            </div>
          </Card>

          <DataTable
            id="user-memberships"
            title={t('memberships.title')}
            icon={<Building2 size={20} strokeWidth={1.8} />}
            tone="blue"
            rows={user.memberships}
            rowKey={(m) => m.operatorId}
            empty={{
              icon: <Building2 size={26} strokeWidth={1.8} />,
              title: t('memberships.empty'),
            }}
            columns={[
              {
                id: 'operator',
                header: t('memberships.table.operator'),
                kind: 'primary',
                cell: (m) => (
                  <Link href={`/admin/operators/${m.operatorId}`}>{m.operatorName}</Link>
                ),
              },
              {
                id: 'role',
                header: t('memberships.table.role'),
                cell: (m) => tMemberRole(m.role),
              },
            ]}
          />

          {driverSubscription ? (
            <DriverSubscriptionPanel
              userId={user.id}
              subscription={driverSubscription}
              plans={driverPlans}
            />
          ) : null}

          {canAssignRole && !user.anonymisedAt ? (
            <Card labelledBy="user-role">
              <CardHead
                titleId="user-role"
                icon={<UserRoundCog size={20} strokeWidth={1.8} />}
                tone="violet"
                title={t('role.title')}
              />
              <div className="pt-cbody">
                {user.role === 'SUPER_ADMIN' ? (
                  <Notice tone="info">{t('role.superAdminNote')}</Notice>
                ) : isSelf ? (
                  <Notice tone="info">{t('role.selfNote')}</Notice>
                ) : (
                  <AssignUserRoleButton id={user.id} email={user.email} currentRole={user.role} />
                )}
              </div>
            </Card>
          ) : null}

          {canAssignRole && user.role === 'SUPER_ADMIN' && !user.anonymisedAt ? (
            <Card labelledBy="user-demote">
              <CardHead
                titleId="user-demote"
                icon={<ShieldOff size={20} strokeWidth={1.8} />}
                tone="amber"
                title={t('demote.title')}
              />
              <div className="pt-cbody pt-stack">
                <p className="pt-muted">{t('demote.explain')}</p>
                {isSelf ? (
                  <Notice tone="info">{t('demote.selfNote')}</Notice>
                ) : pendingApproval ? null : (
                  <div className="pt-cluster">
                    <DemoteUserButton id={user.id} email={user.email} />
                  </div>
                )}
              </div>
            </Card>
          ) : null}

          {canAssignRole && pendingApproval ? (
            <Card labelledBy="user-approval">
              <CardHead
                titleId="user-approval"
                icon={<Clock size={20} strokeWidth={1.8} />}
                tone="amber"
                title={t('approval.title')}
              />
              <div className="pt-cbody pt-stack">
                <Notice tone="warn">
                  {t('approval.body', {
                    requestedByRole: pendingApproval.requestedByRole,
                    reason: pendingApproval.reason,
                  })}
                </Notice>
                <p className="pt-muted">
                  {t('approval.expiresAt')}: {dateTime(pendingApproval.expiresAt)}
                </p>
                <div className="pt-cluster">
                  {pendingApproval.requestedBy === session.user.id ? (
                    <span className="pt-muted">{t('approval.selfRequestNote')}</span>
                  ) : (
                    <ApproveUserDemotionButton
                      approvalId={pendingApproval.id}
                      userId={user.id}
                      email={user.email}
                    />
                  )}
                  <RejectUserDemotionButton
                    approvalId={pendingApproval.id}
                    userId={user.id}
                    email={user.email}
                  />
                </div>
              </div>
            </Card>
          ) : null}

          <Card labelledBy="user-activity">
            <CardHead
              titleId="user-activity"
              icon={<Activity size={20} strokeWidth={1.8} />}
              tone="cyan"
              title={t('activity.title')}
            />
            {user.recentActivity.length === 0 ? (
              <StateBlock
                icon={<Activity size={26} strokeWidth={1.8} />}
                title={t('activity.empty')}
              />
            ) : (
              <div className="pt-cbody">
                <ol className="pt-timeline">
                  {user.recentActivity.map((entry) => (
                    <li key={entry.id} className={`pt-t-${AUDIT_TONE[actionTone(entry.action)]}`}>
                      <b>{actionLabel(tAudit, entry.action)}</b>
                      <small>
                        <span className="pt-mono">
                          {entry.actorId ? entry.actorId.slice(0, 10) : tAudit('system')}
                        </span>
                        {' · '}
                        {entry.actorRole ?? '—'}
                        {' · '}
                        <time dateTime={entry.createdAt}>
                          {formatRelativeTime(entry.createdAt, tAudit, format)}
                        </time>
                      </small>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  )
}
