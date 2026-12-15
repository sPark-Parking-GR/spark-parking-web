'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { Search } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useDashboardFormatters } from '@/lib/use-dashboard-formatters'
import { EmptyState } from './EmptyState'
import { SuspendOperatorButton } from './SuspendOperatorButton'
import { ReactivateOperatorButton } from './ReactivateOperatorButton'
import { VerifyOperatorButton } from './VerifyOperatorButton'
import { StatusPill } from './portal/StatusPill'
import { DataTable } from './portal/DataTable'
import { Toolbar } from './portal/Toolbar'
import type { Tone } from './portal/tone'
import type {
  OperatorLifecycleStatus,
  OperatorStatus,
  OperatorSubscriptionStatus,
  OperatorSummary,
} from '@/lib/operator-actions'

interface Props {
  items: OperatorSummary[]
  canWrite: boolean
}

const STATUS_PILL: Record<OperatorStatus, { labelKey: string; tone: Tone }> = {
  PENDING: { labelKey: 'operatorStatus.pending', tone: 'warn' },
  VERIFIED: { labelKey: 'operatorStatus.verified', tone: 'good' },
  SUSPENDED: { labelKey: 'operatorStatus.suspended', tone: 'bad' },
}

const LIFECYCLE_TONE: Record<Exclude<OperatorLifecycleStatus, 'ACTIVE'>, Tone> = {
  ARCHIVED: 'warn',
  TOMBSTONED: 'bad',
  PURGED: 'neutral',
}

const STATUS_FILTERS: Array<OperatorStatus | 'ALL'> = ['ALL', 'PENDING', 'VERIFIED', 'SUSPENDED']

const LIFECYCLE_FILTERS: Array<OperatorLifecycleStatus | 'ALL'> = [
  'ALL',
  'ACTIVE',
  'ARCHIVED',
  'TOMBSTONED',
]

const SUBSCRIPTION_TONE: Record<OperatorSubscriptionStatus, Tone> = {
  TRIALING: 'pri',
  ACTIVE: 'good',
  PAST_DUE: 'bad',
  CANCELLED: 'neutral',
}

function matchesQuery(item: OperatorSummary, q: string): boolean {
  return [item.name, item.legalName, item.taxId].some((field) =>
    field ? field.toLowerCase().includes(q) : false,
  )
}

export function OperatorsTable({ items, canWrite }: Props) {
  const t = useTranslations('onboarding')
  const tLifecycle = useTranslations('adminLifecycle')
  const tPortal = useTranslations('portal')
  const format = useDashboardFormatters()
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<OperatorStatus | 'ALL'>('ALL')
  const [lifecycleFilter, setLifecycleFilter] = useState<OperatorLifecycleStatus | 'ALL'>('ALL')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return items.filter((item) => {
      if (statusFilter !== 'ALL' && item.status !== statusFilter) return false
      if (lifecycleFilter !== 'ALL' && item.lifecycleStatus !== lifecycleFilter) return false
      if (q && !matchesQuery(item, q)) return false
      return true
    })
  }, [items, query, statusFilter, lifecycleFilter])

  const clearFilters = () => {
    setQuery('')
    setStatusFilter('ALL')
    setLifecycleFilter('ALL')
  }

  return (
    <>
      <Toolbar count={t('operators.count', { count: filtered.length })}>
        <div className="pt-search" role="search">
          <Search size={17} strokeWidth={1.8} aria-hidden="true" />
          <input
            className="pt-search__input"
            type="search"
            value={query}
            placeholder={t('operators.searchPlaceholder')}
            aria-label={t('operators.searchPlaceholder')}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <select
          className="pt-select"
          value={statusFilter}
          aria-label={t('operators.filters.statusAria')}
          onChange={(e) => setStatusFilter(e.target.value as OperatorStatus | 'ALL')}
        >
          {STATUS_FILTERS.map((status) => (
            <option key={status} value={status}>
              {status === 'ALL'
                ? t('operators.filters.anyStatus')
                : t(STATUS_PILL[status].labelKey)}
            </option>
          ))}
        </select>
        <select
          className="pt-select"
          value={lifecycleFilter}
          aria-label={t('operators.filters.lifecycleAria')}
          onChange={(e) => setLifecycleFilter(e.target.value as OperatorLifecycleStatus | 'ALL')}
        >
          {LIFECYCLE_FILTERS.map((lifecycle) => (
            <option key={lifecycle} value={lifecycle}>
              {lifecycle === 'ALL'
                ? t('operators.filters.anyLifecycle')
                : lifecycle === 'ACTIVE'
                  ? t('operators.filters.lifecycleActive')
                  : tLifecycle(`status.${lifecycle}`)}
            </option>
          ))}
        </select>
      </Toolbar>

      {filtered.length === 0 ? (
        <EmptyState
          title={t('operators.empty.title')}
          message={t('operators.emptyFiltered')}
          action={
            <button type="button" className="pt-btn pt-btn--sm" onClick={clearFilters}>
              {tPortal('clearFilters')}
            </button>
          }
        />
      ) : (
        <DataTable
          label={t('operators.title')}
          linked
          rows={filtered}
          rowKey={(item) => item.id}
          sort={{ default: { key: 'created', dir: 'desc' } }}
          columns={[
            {
              id: 'name',
              header: t('operatorTable.name'),
              kind: 'primary',
              cell: (item) => (
                <>
                  <Link href={`/admin/operators/${item.id}`}>{item.name}</Link>
                  {item.legalName && item.legalName !== item.name ? (
                    <span className="pt-cell-sub">{item.legalName}</span>
                  ) : null}
                </>
              ),
              sort: { value: (item) => item.name },
            },
            {
              id: 'status',
              header: t('operatorTable.status'),
              cell: (item) => {
                const lifecycleTone =
                  item.lifecycleStatus !== 'ACTIVE' ? LIFECYCLE_TONE[item.lifecycleStatus] : null
                return (
                  <div className="pt-cluster">
                    <StatusPill tone={STATUS_PILL[item.status].tone} size="sm">
                      {t(STATUS_PILL[item.status].labelKey)}
                    </StatusPill>
                    {lifecycleTone ? (
                      <StatusPill tone={lifecycleTone} size="sm">
                        {tLifecycle(`status.${item.lifecycleStatus}`)}
                      </StatusPill>
                    ) : null}
                  </div>
                )
              },
              sort: { value: (item) => t(STATUS_PILL[item.status].labelKey) },
            },
            {
              id: 'plan',
              header: t('operatorTable.plan'),
              cell: (item) =>
                item.subscription ? (
                  <>
                    <span>{item.subscription.planName}</span>
                    {item.subscription.status !== 'ACTIVE' ? (
                      <StatusPill tone={SUBSCRIPTION_TONE[item.subscription.status]} size="sm">
                        {item.subscription.status === 'TRIALING' && item.subscription.trialEndsAt
                          ? t('operatorTable.trialUntil', {
                              date: format.dateTime(new Date(item.subscription.trialEndsAt), {
                                dateStyle: 'medium',
                              }),
                            })
                          : t(`subscriptionStatus.${item.subscription.status}`)}
                      </StatusPill>
                    ) : null}
                  </>
                ) : (
                  <span className="pt-dim">—</span>
                ),
              sort: { value: (item) => item.subscription?.planName ?? null },
            },
            {
              id: 'facilities',
              header: t('operatorTable.facilities'),
              kind: 'num',
              cell: (item) => format.number(item.facilityCount),
              sort: { value: (item) => item.facilityCount },
            },
            {
              id: 'members',
              header: t('operatorTable.members'),
              kind: 'num',
              cell: (item) => format.number(item.memberCount),
              sort: { value: (item) => item.memberCount },
            },
            {
              id: 'bookings',
              header: t('operatorTable.recentBookings'),
              kind: 'num',
              cell: (item) => format.number(item.recentBookings),
              sort: { value: (item) => item.recentBookings, firstDir: 'desc' },
            },
            {
              id: 'created',
              header: t('operatorTable.createdAt'),
              kind: 'date',
              className: 'pt-muted',
              cell: (item) =>
                format.dateTime(new Date(item.createdAt), {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                }),
              sort: { value: (item) => new Date(item.createdAt).getTime(), firstDir: 'desc' },
            },
            {
              id: 'actions',
              header: t('operatorTable.actions'),
              kind: 'actions',
              cell: (item) =>
                item.status === 'VERIFIED' && canWrite ? (
                  <SuspendOperatorButton id={item.id} />
                ) : item.status === 'SUSPENDED' && canWrite ? (
                  <ReactivateOperatorButton id={item.id} />
                ) : item.status === 'PENDING' && canWrite ? (
                  <VerifyOperatorButton id={item.id} />
                ) : (
                  <span className="pt-dim">—</span>
                ),
            },
          ]}
        />
      )}
    </>
  )
}
