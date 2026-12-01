import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import { getDashboardFormatters } from '@/lib/get-dashboard-formatters'
import { Activity } from 'lucide-react'
import { AuditFilters } from '@/components/AuditFilters'
import { EmptyState } from '@/components/EmptyState'
import { PageHeader } from '@/components/PageHeader'
import { Pagination } from '@/components/Pagination'
import { SearchInput } from '@/components/SearchInput'
import { Card, IconTile } from '@/components/portal/Card'
import { Toolbar } from '@/components/portal/Toolbar'
import type { Tone } from '@/components/portal/tone'
import { listAuditLog } from '@/lib/audit-api'
import { actionLabel, actionTone, formatRelativeTime } from '@/lib/audit-format'
import type { AuditTone } from '@/lib/audit-format'
import { buildQuery, loadPage, requireSession } from '@/lib/dal'

const PAGE_SIZE = 20

const ROW_TONE: Record<AuditTone, Tone> = {
  primary: 'pri',
  success: 'good',
  warning: 'warn',
  danger: 'bad',
}

interface PageProps {
  searchParams: Promise<{ skip?: string; action?: string; actorQuery?: string }>
}

export default async function AuditPage({ searchParams }: PageProps) {
  await requireSession()

  const t = await getTranslations('insights.audit')
  const tPortal = await getTranslations('portal')
  const format = await getDashboardFormatters()
  const { skip: skipParam, action, actorQuery } = await searchParams
  const skip = Math.max(0, parseInt(skipParam ?? '0', 10) || 0)
  const actorQueryTrimmed = actorQuery?.trim() || undefined

  const { items, total } = await loadPage(
    () => listAuditLog({ skip, take: PAGE_SIZE, action, actorQuery: actorQueryTrimmed }),
    { redirects: { 403: '/dashboard' } },
  )

  const buildHref = (nextSkip: number) =>
    buildQuery('/admin/audit', { skip: nextSkip, action, actorQuery: actorQueryTrimmed })

  const hasFilters = Boolean(action || actorQueryTrimmed)

  return (
    <div className="pt-page">
      <PageHeader title={t('title')} description={t('description')} />
      <Toolbar>
        <SearchInput param="actorQuery" placeholder={t('filters.actorPlaceholder')} />
        <AuditFilters />
      </Toolbar>

      {items.length === 0 ? (
        <EmptyState
          title={t('emptyTitle')}
          message={hasFilters ? t('emptyFiltered') : t('emptyMessage')}
          action={
            hasFilters ? (
              <Link href="/admin/audit" className="pt-btn pt-btn--sm">
                {tPortal('clearFilters')}
              </Link>
            ) : undefined
          }
        />
      ) : (
        <>
          <Card index={0} label={t('title')}>
            <ul className="pt-list">
              {items.map((entry) => {
                const absolute = format.dateTime(new Date(entry.createdAt), {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                })
                return (
                  <li key={entry.id}>
                    <IconTile tone={ROW_TONE[actionTone(entry.action)]} size="sm">
                      <Activity size={18} strokeWidth={1.8} />
                    </IconTile>
                    <div className="pt-list__main">
                      <span className="pt-list__title">
                        {entry.actorName ?? t('system')} {actionLabel(t, entry.action)}
                      </span>
                      <span className="pt-list__sub pt-trunc" title={entry.entityId}>
                        {entry.entityType} ·{' '}
                        {entry.entityLabel
                          ? `${entry.entityLabel} (${entry.entityId.slice(0, 10)})`
                          : entry.entityId.slice(0, 10)}
                      </span>
                    </div>
                    <div className="pt-list__end">
                      <time className="pt-small pt-dim" dateTime={entry.createdAt} title={absolute}>
                        {formatRelativeTime(entry.createdAt, t, format)}
                      </time>
                    </div>
                  </li>
                )
              })}
            </ul>
          </Card>
          <Pagination skip={skip} take={PAGE_SIZE} total={total} buildHref={buildHref} sticky />
        </>
      )}
    </div>
  )
}
