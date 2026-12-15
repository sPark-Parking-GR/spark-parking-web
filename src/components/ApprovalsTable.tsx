import { getTranslations } from 'next-intl/server'
import { getDashboardFormatters } from '@/lib/get-dashboard-formatters'
import { ApproveRequestButton } from './ApproveRequestButton'
import { RejectRequestButton } from './RejectRequestButton'
import { TableCard } from './portal/TableCard'
import type { LifecycleApprovalRequest } from '@/lib/lifecycle-api'

interface Props {
  items: LifecycleApprovalRequest[]
  currentUserId: string
}

export async function ApprovalsTable({ items, currentUserId }: Props) {
  const t = await getTranslations('adminLifecycle')
  const format = await getDashboardFormatters()
  const date = (iso: string) =>
    format.dateTime(new Date(iso), { dateStyle: 'medium', timeStyle: 'short' })

  return (
    <TableCard label={t('approvals.title')}>
      <table className="pt-tbl pt-tbl--stack">
        <thead>
          <tr>
            <th scope="col">{t('approvals.table.resource')}</th>
            <th scope="col">{t('approvals.table.reason')}</th>
            <th scope="col">{t('approvals.table.requestedBy')}</th>
            <th scope="col" className="pt-r">
              {t('approvals.table.requestedAt')}
            </th>
            <th scope="col" className="pt-r">
              {t('approvals.table.expiresAt')}
            </th>
            <th scope="col" className="pt-c-actions">
              <span className="pt-sr">{t('approvals.table.actions')}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => {
            const isSelf = item.requestedBy === currentUserId
            const resourceLabel = `${t(`resourceType.${item.resourceType}`)} · ${item.resourceId.slice(0, 10)}`
            return (
              <tr key={item.id}>
                <td className="pt-ref pt-mono">{resourceLabel}</td>
                <td data-label={t('approvals.table.reason')} className="pt-wrap pt-muted">
                  {item.reason}
                </td>
                <td data-label={t('approvals.table.requestedBy')} className="pt-mono pt-muted">
                  {item.requestedBy.slice(0, 10)}
                </td>
                <td data-label={t('approvals.table.requestedAt')} className="pt-r pt-muted">
                  {date(item.createdAt)}
                </td>
                <td data-label={t('approvals.table.expiresAt')} className="pt-r pt-muted">
                  {date(item.expiresAt)}
                </td>
                <td className="pt-c-actions">
                  <div className="pt-cluster">
                    {isSelf ? (
                      <span className="pt-muted pt-small">{t('approvals.selfRequestNote')}</span>
                    ) : (
                      <ApproveRequestButton id={item.id} resourceLabel={resourceLabel} />
                    )}
                    <RejectRequestButton id={item.id} resourceLabel={resourceLabel} />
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
