import Link from 'next/link'
import { redirect } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { hasPlatformPermission } from '@spark/types'
import { getDashboardFormatters } from '@/lib/get-dashboard-formatters'
import { Activity, Download } from 'lucide-react'
import { AuditEntryDetail } from '@/components/AuditEntryDetail'
import { AuditEntryDialog } from '@/components/AuditEntryDialog'
import { AuditFilters } from '@/components/AuditFilters'
import { EmptyState } from '@/components/EmptyState'
import { PageHeader } from '@/components/PageHeader'
import { Pagination } from '@/components/Pagination'
import { SearchInput } from '@/components/SearchInput'
import { Card, IconTile } from '@/components/portal/Card'
import { Toolbar } from '@/components/portal/Toolbar'
import type { Tone } from '@/components/portal/tone'
import { ApiError, AuthRequiredError } from '@/lib/api'
import {
  AUDIT_EXPORT_FORMATS,
  auditFilterQuery,
  getAuditLogEntry,
  listAuditLog,
  type AuditLogDetail,
} from '@/lib/audit-api'
import { actionLabel, actionTone, formatRelativeTime } from '@/lib/audit-format'
import type { AuditTone } from '@/lib/audit-format'
import { buildQuery, loadPage, requireSession } from '@/lib/dal'

const PAGE_SIZE = 20

const ENTRY_ID = /^[A-Za-z0-9_-]{1,64}$/

const ROW_TONE: Record<AuditTone, Tone> = {
  primary: 'pri',
  success: 'good',
  warning: 'warn',
  danger: 'bad',
}

interface PageProps {
  searchParams: Promise<{ skip?: string; action?: string; actorQuery?: string; entry?: string }>
}

// Null when the entry does not exist (or the id is malformed): the dialog says so rather
// than failing the whole list underneath it. Every successful load is itself audited by the
// API, which is why the row links never prefetch.
async function loadEntry(id: string): Promise<AuditLogDetail | null> {
  if (!ENTRY_ID.test(id)) return null
  try {
    return await getAuditLogEntry(id)
  } catch (err) {
    if (err instanceof AuthRequiredError) redirect('/login')
    if (err instanceof ApiError && err.status === 403) redirect('/dashboard')
    if (err instanceof ApiError && (err.status === 404 || err.status === 400)) return null
    throw err
  }
}

export default async function AuditPage({ searchParams }: PageProps) {
  const session = await requireSession()

  const t = await getTranslations('insights.audit')
  const tPortal = await getTranslations('portal')
  const format = await getDashboardFormatters()
  const { skip: skipParam, action, actorQuery, entry: entryId } = await searchParams
  const skip = Math.max(0, parseInt(skipParam ?? '0', 10) || 0)
  const actorQueryTrimmed = actorQuery?.trim() || undefined

  const [{ items, total }, entry] = await Promise.all([
    loadPage(() => listAuditLog({ skip, take: PAGE_SIZE, action, actorQuery: actorQueryTrimmed }), {
      redirects: { 403: '/dashboard' },
    }),
    entryId ? loadEntry(entryId) : Promise.resolve(undefined),
  ])

  const listParams = { skip, action, actorQuery: actorQueryTrimmed }
  const buildHref = (nextSkip: number) =>
    buildQuery('/admin/audit', { ...listParams, skip: nextSkip })
  const entryHref = (id: string) => buildQuery('/admin/audit', { ...listParams, entry: id })
  const closeHref = buildQuery('/admin/audit', listParams)

  const canExport = session.user
    ? hasPlatformPermission(session.user.role, 'identity:audit.export')
    : false
  const filterQuery = auditFilterQuery({ action, actorQuery: actorQueryTrimmed })
  const exportHref = (exportFormat: string) => {
    const query = new URLSearchParams(filterQuery)
    query.set('format', exportFormat)
    return `/admin/audit/export?${query.toString()}`
  }

  const hasFilters = Boolean(action || actorQueryTrimmed)
  const absoluteTime = (iso: string) =>
    format.dateTime(new Date(iso), { dateStyle: 'medium', timeStyle: 'short' })

  return (
    <div className="pt-page">
      <PageHeader title={t('title')} description={t('description')} />
      <Toolbar>
        <SearchInput param="actorQuery" placeholder={t('filters.actorPlaceholder')} />
        <AuditFilters />
        {canExport
          ? AUDIT_EXPORT_FORMATS.map((exportFormat) => (
              <a
                key={exportFormat}
                className="pt-btn pt-btn--sm"
                href={exportHref(exportFormat)}
                download
                title={t('export.hint')}
              >
                <Download size={15} strokeWidth={1.8} aria-hidden="true" />
                {t(`export.${exportFormat}`)}
              </a>
            ))
          : null}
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
              {items.map((item) => {
                const absolute = absoluteTime(item.createdAt)
                return (
                  <li key={item.id}>
                    <IconTile tone={ROW_TONE[actionTone(item.action)]} size="sm">
                      <Activity size={18} strokeWidth={1.8} />
                    </IconTile>
                    <div className="pt-list__main">
                      <span className="pt-list__title">
                        {item.actorName ?? t('system')} {actionLabel(t, item.action)}
                      </span>
                      <span className="pt-list__sub pt-trunc" title={item.entityId}>
                        {item.entityType} ·{' '}
                        {item.entityLabel
                          ? `${item.entityLabel} (${item.entityId.slice(0, 10)})`
                          : item.entityId.slice(0, 10)}
                      </span>
                    </div>
                    <div className="pt-list__end">
                      <time className="pt-small pt-dim" dateTime={item.createdAt} title={absolute}>
                        {formatRelativeTime(item.createdAt, t, format)}
                      </time>
                      <Link
                        href={entryHref(item.id)}
                        scroll={false}
                        prefetch={false}
                        className="pt-btn pt-btn--sm"
                        aria-label={`${t('detail.open')}: ${actionLabel(t, item.action)}`}
                      >
                        {t('detail.open')}
                      </Link>
                    </div>
                  </li>
                )
              })}
            </ul>
          </Card>
          <Pagination skip={skip} take={PAGE_SIZE} total={total} buildHref={buildHref} sticky />
        </>
      )}

      {entry !== undefined ? (
        <AuditEntryDialog title={t('detail.title')} closeHref={closeHref}>
          {entry ? (
            <AuditEntryDetail entry={entry} when={absoluteTime(entry.createdAt)} />
          ) : (
            <p className="pt-modal__text">{t('detail.notFound')}</p>
          )}
        </AuditEntryDialog>
      ) : null}
    </div>
  )
}
