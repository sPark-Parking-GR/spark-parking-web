'use client'

import { Activity } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useState } from 'react'
import type { OperatorAuditItem, OperatorAuditList } from '@spark/types'
import { EmptyState } from '@/components/EmptyState'
import { Spinner } from '@/components/Spinner'
import { Card, IconTile } from '@/components/portal/Card'
import type { Tone } from '@/components/portal/tone'
import { actionLabel, actionTone, formatRelativeTime } from '@/lib/audit-format'
import type { AuditTone } from '@/lib/audit-format'
import { loadMoreAuditAction } from '@/lib/operator-analytics-actions'
import type { LoadMoreAuditInput } from '@/lib/operator-analytics-actions'
import { useDashboardFormatters } from '@/lib/use-dashboard-formatters'

const ROW_TONE: Record<AuditTone, Tone> = {
  primary: 'pri',
  success: 'good',
  warning: 'warn',
  danger: 'bad',
}

interface Props {
  scope: LoadMoreAuditInput['scope']
  operatorId: string
  /** The filters as they are in the page's query string, so a further page matches the first. */
  filters: NonNullable<LoadMoreAuditInput['filters']>
  initial: OperatorAuditList
  filtered: boolean
}

/** The audit feed: the first page comes with the page, the rest by cursor on request. */
export function AuditFeed({ scope, operatorId, filters, initial, filtered }: Props) {
  const t = useTranslations('insights.audit')
  const tFeed = useTranslations('operatorAnalytics.log')
  const format = useDashboardFormatters()
  const [items, setItems] = useState<OperatorAuditItem[]>(initial.items)
  const [cursor, setCursor] = useState<string | null>(initial.nextCursor)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<'forbidden' | 'failed' | null>(null)

  const loadMore = async () => {
    if (cursor === null || loading) return
    setLoading(true)
    setError(null)
    const result = await loadMoreAuditAction({ scope, operatorId, filters, cursor })
    setLoading(false)
    if (!result.ok) {
      setError(result.reason === 'forbidden' ? 'forbidden' : 'failed')
      return
    }
    setItems((current) => [...current, ...result.page.items])
    setCursor(result.page.nextCursor)
  }

  if (items.length === 0) {
    return (
      <EmptyState
        title={tFeed('emptyTitle')}
        message={filtered ? tFeed('emptyFiltered') : tFeed('emptyMessage')}
      />
    )
  }

  return (
    <>
      <Card index={0} label={tFeed('feedLabel')}>
        <ul className="pt-list">
          {items.map((item) => (
            <li key={item.id}>
              <IconTile tone={ROW_TONE[actionTone(item.action)]} size="sm">
                <Activity size={18} strokeWidth={1.8} />
              </IconTile>
              <div className="pt-list__main">
                <span className="pt-list__title">
                  {item.actorName ?? t('system')} {actionLabel(t, item.action)}
                </span>
                <span className="pt-list__sub pt-trunc">
                  {item.entityLabel ?? item.entityId.slice(0, 10)}
                </span>
              </div>
              <div className="pt-list__end">
                <time
                  className="pt-small pt-dim"
                  dateTime={item.createdAt}
                  title={format.dateTime(item.createdAt, {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  })}
                >
                  {formatRelativeTime(item.createdAt, t, format)}
                </time>
              </div>
            </li>
          ))}
        </ul>
      </Card>
      {error ? (
        <p className="pt-small pt-dim" role="alert">
          {error === 'forbidden' ? tFeed('forbidden') : tFeed('loadError')}
        </p>
      ) : null}
      {cursor !== null ? (
        <div className="pt-pager">
          <button type="button" className="pt-btn" disabled={loading} onClick={loadMore}>
            {loading ? <Spinner size={15} /> : null}
            {loading ? tFeed('loadingMore') : tFeed('loadMore')}
          </button>
        </div>
      ) : null}
    </>
  )
}
