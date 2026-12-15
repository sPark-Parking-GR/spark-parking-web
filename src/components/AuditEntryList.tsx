import Link from 'next/link'
import type { ReactNode } from 'react'
import { getTranslations } from 'next-intl/server'
import { Activity } from 'lucide-react'
import { Card, IconTile } from './portal/Card'
import { StateBlock } from './portal/StateBlock'
import type { Tone } from './portal/tone'
import type { AuditLogItem } from '@/lib/audit-api'
import { actionLabel, actionTone, formatRelativeTime } from '@/lib/audit-format'
import type { AuditTone } from '@/lib/audit-format'
import { getDashboardFormatters } from '@/lib/get-dashboard-formatters'

const ROW_TONE: Record<AuditTone, Tone> = {
  primary: 'pri',
  success: 'good',
  warning: 'warn',
  danger: 'bad',
}

interface Props {
  items: AuditLogItem[]
  label: string
  /** Where each row's "open" link leads. Opening an entry is itself audited, so never prefetched. */
  entryHref: (id: string) => string
  index?: number
  header?: ReactNode
  /** Shown in place of the list when there are no rows. */
  emptyTitle?: string
}

/** The audit trail's row list, shared by the audit page and every entity page that embeds it. */
export async function AuditEntryList({
  items,
  label,
  entryHref,
  index = 0,
  header,
  emptyTitle,
}: Props) {
  const t = await getTranslations('insights.audit')
  const format = await getDashboardFormatters()

  return (
    <Card index={index} label={label}>
      {header}
      {items.length === 0 && emptyTitle ? (
        <StateBlock icon={<Activity size={26} strokeWidth={1.8} />} title={emptyTitle} />
      ) : null}
      <ul className="pt-list" hidden={items.length === 0}>
        {items.map((item) => {
          const absolute = format.dateTime(new Date(item.createdAt), {
            dateStyle: 'medium',
            timeStyle: 'short',
          })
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
  )
}
