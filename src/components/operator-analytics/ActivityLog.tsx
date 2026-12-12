import { Download } from 'lucide-react'
import { getTranslations } from 'next-intl/server'
import { TabError } from '@/components/admin-analytics/TabError'
import { listFacilities } from '@/lib/api'
import { getOperatorMembers } from '@/lib/team-api'
import { loadOperatorSection } from '@/lib/operator-analytics-load'
import { listMyAudit, listOperatorAudit } from '@/lib/operator-analytics-api'
import { auditExportSearch, auditRangeIso } from '@/lib/operator-analytics-schema'
import type { AuditFilterParams } from '@/lib/operator-analytics-schema'
import { AuditFeed } from './AuditFeed'
import { AuditFeedFilters } from './AuditFeedFilters'

const PAGE_SIZE = 25
const FACILITY_LIMIT = 100

interface Props {
  scope: 'team' | 'me'
  operatorId: string
  filters: AuditFilterParams
}

/**
 * The first page of an audit feed with its filters. The team feed is the owner's and carries
 * a member filter and the CSV export; the personal one is always the caller's own and has
 * neither.
 */
export async function ActivityLog({ scope, operatorId, filters: requested }: Props) {
  const filters = scope === 'me' ? { ...requested, actorId: undefined } : requested
  const [t, tPerf] = await Promise.all([
    getTranslations('operatorAnalytics.log'),
    getTranslations('operatorAnalytics'),
  ])
  const range = auditRangeIso(filters.fromDay, filters.toDay)
  const query = {
    operatorId,
    action: filters.action,
    facilityId: filters.facilityId,
    ...range,
    limit: PAGE_SIZE,
  }

  const [page, facilities, members] = await Promise.all([
    loadOperatorSection(() =>
      scope === 'team'
        ? listOperatorAudit({ ...query, actorId: filters.actorId })
        : listMyAudit(query),
    ),
    listFacilities({ take: FACILITY_LIMIT }).then(
      ({ items }) => items.map(({ id, name }) => ({ id, name })),
      () => [],
    ),
    scope === 'team'
      ? getOperatorMembers(operatorId).then(
          (rows) => rows.map((row) => ({ id: row.userId, label: row.email })),
          () => [],
        )
      : Promise.resolve(undefined),
  ])

  if (!page.ok) return <TabError title={tPerf('tabs.log')} message={tPerf('errors.loadFailed')} />

  const filtered = Boolean(
    filters.actorId || filters.action || filters.facilityId || filters.fromDay || filters.toDay,
  )

  return (
    <>
      <AuditFeedFilters members={members} facilities={facilities}>
        {scope === 'team' ? (
          <a
            className="pt-btn pt-btn--sm"
            href={`/dashboard/team/activity/export?${auditExportSearch(operatorId, filters)}`}
            download
            title={t('exportHint')}
          >
            <Download size={15} strokeWidth={1.8} aria-hidden="true" />
            {t('export')}
          </a>
        ) : null}
      </AuditFeedFilters>
      <AuditFeed
        key={auditExportSearch(operatorId, filters)}
        scope={scope}
        operatorId={operatorId}
        filters={{
          actorId: filters.actorId,
          action: filters.action,
          facilityId: filters.facilityId,
          from: filters.fromDay,
          to: filters.toDay,
        }}
        initial={page.data}
        filtered={filtered}
      />
    </>
  )
}
