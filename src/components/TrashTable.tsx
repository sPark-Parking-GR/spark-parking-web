import { getTranslations } from 'next-intl/server'
import { getDashboardFormatters } from '@/lib/get-dashboard-formatters'
import { LifecycleActionButton } from './LifecycleActionButton'
import { StatusPill } from './portal/StatusPill'
import { TableCard } from './portal/TableCard'
import type { Tone } from './portal/tone'
import { retentionDays } from '@/lib/lifecycle-format'
import type { LifecycleTrashItem } from '@/lib/lifecycle-api'

interface Props {
  items: LifecycleTrashItem[]
  canWrite: boolean
  canPurge: boolean
}

const STATUS_TONE: Record<LifecycleTrashItem['status'], Tone> = {
  ARCHIVED: 'warn',
  TOMBSTONED: 'bad',
  PURGED: 'neutral',
}

const RESTORE_CLASS = 'pt-btn pt-btn--sm'
const DESTROY_CLASS = 'pt-btn pt-btn--sm pt-btn--danger-soft'

export async function TrashTable({ items, canWrite, canPurge }: Props) {
  const t = await getTranslations('adminLifecycle')
  const format = await getDashboardFormatters()

  return (
    <TableCard label={t('trash.title')}>
      <table className="pt-tbl pt-tbl--stack">
        <thead>
          <tr>
            <th scope="col">{t('trash.table.name')}</th>
            <th scope="col">{t('trash.table.type')}</th>
            <th scope="col">{t('trash.table.status')}</th>
            <th scope="col">{t('trash.table.reason')}</th>
            <th scope="col" className="pt-r">
              {t('trash.table.changedAt')}
            </th>
            <th scope="col">{t('trash.table.retention')}</th>
            <th scope="col" className="pt-c-actions">
              <span className="pt-sr">{t('trash.table.actions')}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => {
            const days = item.status === 'TOMBSTONED' ? retentionDays(item.purgeAfter) : null
            return (
              <tr key={`${item.resourceType}-${item.id}`}>
                <td className="pt-ref">{item.name}</td>
                <td data-label={t('trash.table.type')} className="pt-muted">
                  {t(`resourceType.${item.resourceType}`)}
                </td>
                <td data-label={t('trash.table.status')}>
                  <StatusPill tone={STATUS_TONE[item.status]} size="sm">
                    {t(`status.${item.status}`)}
                  </StatusPill>
                </td>
                <td data-label={t('trash.table.reason')} className="pt-wrap pt-muted">
                  {item.reason ?? t('trash.noReason')}
                </td>
                <td data-label={t('trash.table.changedAt')} className="pt-r pt-muted">
                  {item.changedAt
                    ? format.dateTime(new Date(item.changedAt), {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })
                    : t('trash.noReason')}
                </td>
                <td data-label={t('trash.table.retention')}>
                  {days === null ? (
                    <span className="pt-muted">{t('trash.noReason')}</span>
                  ) : (
                    <StatusPill tone={days <= 0 ? 'bad' : days <= 3 ? 'warn' : 'neutral'} size="sm">
                      {days < 0
                        ? t('trash.retention.overdue')
                        : days === 0
                          ? t('trash.retention.today')
                          : days === 1
                            ? t('trash.retention.tomorrow')
                            : t('trash.retention.inDays', { count: days })}
                    </StatusPill>
                  )}
                </td>
                <td className="pt-c-actions">
                  <div className="pt-cluster">
                    {canWrite && item.status !== 'PURGED' ? (
                      <LifecycleActionButton
                        resourceType={item.resourceType}
                        resourceId={item.id}
                        resourceLabel={item.name}
                        action="restore"
                        triggerClassName={RESTORE_CLASS}
                      />
                    ) : null}
                    {canPurge && item.status === 'ARCHIVED' ? (
                      <LifecycleActionButton
                        resourceType={item.resourceType}
                        resourceId={item.id}
                        resourceLabel={item.name}
                        action="tombstone"
                        triggerClassName={DESTROY_CLASS}
                      />
                    ) : null}
                    {canPurge && item.status === 'TOMBSTONED' ? (
                      <LifecycleActionButton
                        resourceType={item.resourceType}
                        resourceId={item.id}
                        resourceLabel={item.name}
                        action="purge"
                        triggerClassName={DESTROY_CLASS}
                      />
                    ) : null}
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </TableCard>
  )
}
