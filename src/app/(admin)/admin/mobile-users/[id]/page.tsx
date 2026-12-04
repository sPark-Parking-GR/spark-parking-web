import { redirect } from 'next/navigation'
import {
  Activity,
  Check,
  CreditCard,
  KeyRound,
  LifeBuoy,
  Smartphone,
  TriangleAlert,
  X,
} from 'lucide-react'
import { getTranslations } from 'next-intl/server'
import { getDashboardFormatters } from '@/lib/get-dashboard-formatters'
import { hasPlatformPermission } from '@spark/types'
import { PageHeader } from '@/components/PageHeader'
import { MobileUserActions } from '@/components/MobileUserActions'
import { Card, CardHead } from '@/components/portal/Card'
import { DataTable } from '@/components/portal/DataTable'
import { KeyValueGrid } from '@/components/portal/KeyValueGrid'
import { Notice } from '@/components/portal/Notice'
import { StateBlock } from '@/components/portal/StateBlock'
import { StatusPill } from '@/components/portal/StatusPill'
import type { Tone } from '@/components/portal/tone'
import { ApiError, AuthRequiredError } from '@/lib/api'
import { requireSession } from '@/lib/dal'
import { getMobileUser } from '@/lib/mobile-user-api'
import { formatMobileDate } from '@/lib/mobile-user-format'
import type { MobileUserDetail, MobileUserStatus } from '@/lib/mobile-user-schema'
import { initialsOf } from '@/lib/shell-account'

interface PageProps {
  params: Promise<{ id: string }>
}

const STATUS_TONE: Record<MobileUserStatus, Tone> = {
  ACTIVE: 'good',
  DEACTIVATED: 'neutral',
  SUSPENDED: 'bad',
  DELETED: 'bad',
}

const STATUS_ICON: Record<MobileUserStatus, typeof Check> = {
  ACTIVE: Check,
  DEACTIVATED: X,
  SUSPENDED: X,
  DELETED: X,
}

export default async function AdminMobileUserDetailPage({ params }: PageProps) {
  const session = await requireSession()
  if (!hasPlatformPermission(session.user.role, 'identity:mobile.read')) {
    redirect('/dashboard')
  }
  const canManage = hasPlatformPermission(session.user.role, 'identity:mobile.manage')

  const { id } = await params
  const [t, tList, format] = await Promise.all([
    getTranslations('adminMobileUsers.detail'),
    getTranslations('adminMobileUsers'),
    getDashboardFormatters(),
  ])

  let user: MobileUserDetail | null = null
  let notFound = false
  try {
    user = await getMobileUser(id)
  } catch (err) {
    if (err instanceof AuthRequiredError) redirect('/login')
    if (err instanceof ApiError && err.status === 403) redirect('/login?error=restricted')
    if (err instanceof ApiError && err.status === 404) notFound = true
  }

  const none = t('none')
  const crumbs = (current: string) =>
    [{ label: t('crumb'), href: '/admin/mobile-users' }, { label: current }] as const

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

  const name = user.displayName ?? user.email
  const StatusIcon = STATUS_ICON[user.status]
  const statusLabel = tList(`status.${user.status}`)

  return (
    <div className="pt-page">
      <PageHeader
        crumbs={crumbs(name)}
        title={name}
        titleAccessory={
          <StatusPill
            tone={STATUS_TONE[user.status]}
            icon={<StatusIcon size={13} strokeWidth={2.4} />}
          >
            {statusLabel}
          </StatusPill>
        }
      />

      <div className="pt-split">
        <div className="pt-sticky">
          <aside className="pt-card pt-idc pt-rise" aria-label={t('account.title')}>
            <div className="pt-idc__cover" aria-hidden="true" />
            <div className="pt-idc__in">
              <span className="pt-avatar" aria-hidden="true">
                {initialsOf(name)}
              </span>
              <div className="pt-idc__text">
                <b>{name}</b>
                {user.displayName ? <small>{user.email}</small> : null}
              </div>
            </div>
            <dl className="pt-kv">
              <div className="pt-kv__item">
                <dt>{t('status')}</dt>
                <dd>
                  <StatusPill tone={STATUS_TONE[user.status]} size="sm">
                    {statusLabel}
                  </StatusPill>
                </dd>
              </div>
              <div className="pt-kv__item">
                <dt>{t('account.created')}</dt>
                <dd>{formatMobileDate(user.createdAt, format)}</dd>
              </div>
              <div className="pt-kv__item">
                <dt>{t('account.lastActive')}</dt>
                <dd>{user.lastActiveAt ? formatMobileDate(user.lastActiveAt, format) : none}</dd>
              </div>
              <div className="pt-kv__item">
                <dt>{t('account.hasPassword')}</dt>
                <dd>{user.hasPassword ? t('yes') : t('no')}</dd>
              </div>
              <div className="pt-kv__item">
                <dt>{t('account.id')}</dt>
                <dd className="pt-mono">{user.id}</dd>
              </div>
            </dl>
          </aside>
        </div>

        <div className="pt-col">
          {canManage ? (
            <Card labelledBy="mobile-user-actions">
              <CardHead
                titleId="mobile-user-actions"
                icon={<LifeBuoy size={20} strokeWidth={1.8} />}
                tone="amber"
                title={t('actions.title')}
              />
              <div className="pt-cbody">
                {user.status === 'DELETED' ? (
                  <Notice tone="info">{t('actions.deletedNote')}</Notice>
                ) : (
                  <MobileUserActions id={user.id} email={user.email} status={user.status} />
                )}
              </div>
            </Card>
          ) : null}

          <DataTable
            id="mobile-user-methods"
            title={t('methods.title')}
            icon={<KeyRound size={20} strokeWidth={1.8} />}
            tone="blue"
            rows={user.methods}
            rowKey={(method) => method.provider}
            empty={{
              icon: <KeyRound size={26} strokeWidth={1.8} />,
              title: t('methods.empty'),
            }}
            columns={[
              {
                id: 'provider',
                header: t('methods.table.provider'),
                kind: 'primary',
                cell: (method) => (
                  <StatusPill tone="neutral" size="sm">
                    {tList(`provider.${method.provider}`)}
                  </StatusPill>
                ),
              },
              {
                id: 'email',
                header: t('methods.table.email'),
                className: 'pt-muted',
                cell: (method) => method.email ?? none,
              },
              {
                id: 'added',
                header: t('methods.table.added'),
                className: 'pt-muted',
                cell: (method) => formatMobileDate(method.createdAt, format),
              },
              {
                id: 'lastUsed',
                header: t('methods.table.lastUsed'),
                className: 'pt-muted',
                cell: (method) =>
                  method.lastUsedAt ? formatMobileDate(method.lastUsedAt, format) : none,
              },
            ]}
          />

          <Card labelledBy="mobile-user-profile">
            <CardHead
              titleId="mobile-user-profile"
              icon={<Smartphone size={20} strokeWidth={1.8} />}
              tone="violet"
              title={t('profile.title')}
            />
            <div className="pt-cbody">
              <KeyValueGrid
                columns={3}
                items={[
                  { label: t('profile.appVersion'), value: user.profile?.appVersion ?? none },
                  { label: t('profile.locale'), value: user.profile?.locale ?? none },
                  {
                    label: t('profile.lastActive'),
                    value: user.profile?.lastActiveAt
                      ? formatMobileDate(user.profile.lastActiveAt, format)
                      : none,
                  },
                ]}
              />
            </div>
          </Card>

          <Card labelledBy="mobile-user-counts">
            <CardHead
              titleId="mobile-user-counts"
              icon={<Activity size={20} strokeWidth={1.8} />}
              tone="green"
              title={t('counts.title')}
            />
            <div className="pt-cbody">
              <KeyValueGrid
                items={[
                  {
                    label: t('counts.bookings'),
                    value: <span className="pt-num">{user.counts.bookings}</span>,
                  },
                  {
                    label: t('counts.vehicles'),
                    value: <span className="pt-num">{user.counts.vehicles}</span>,
                  },
                  {
                    label: t('counts.savedFacilities'),
                    value: <span className="pt-num">{user.counts.savedFacilities}</span>,
                  },
                  {
                    label: t('counts.reviews'),
                    value: <span className="pt-num">{user.counts.reviews}</span>,
                  },
                ]}
              />
            </div>
          </Card>

          <Card labelledBy="mobile-user-subscription">
            <CardHead
              titleId="mobile-user-subscription"
              icon={<CreditCard size={20} strokeWidth={1.8} />}
              tone="amber"
              title={t('subscription.title')}
            />
            {user.subscription ? (
              <div className="pt-cbody">
                <KeyValueGrid
                  columns={3}
                  items={[
                    { label: t('subscription.plan'), value: user.subscription.planName ?? none },
                    { label: t('subscription.status'), value: user.subscription.status },
                    {
                      label: t('subscription.periodEnd'),
                      value: user.subscription.currentPeriodEnd
                        ? formatMobileDate(user.subscription.currentPeriodEnd, format)
                        : none,
                    },
                  ]}
                />
              </div>
            ) : (
              <StateBlock
                icon={<CreditCard size={26} strokeWidth={1.8} />}
                title={t('subscription.none')}
              />
            )}
          </Card>
        </div>
      </div>
    </div>
  )
}
