import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import { getDashboardFormatters } from '@/lib/get-dashboard-formatters'
import { TableCard } from './portal/TableCard'
import { StatusPill } from './portal/StatusPill'
import type { Tone } from './portal/tone'
import type {
  IdentityLifecycleStatus,
  IdentityRole,
  IdentityUserSummary,
} from '@/lib/identity-types'

interface Props {
  items: IdentityUserSummary[]
}

const ROLE_TONE: Record<IdentityRole, Tone> = {
  USER: 'neutral',
  OPERATOR_STAFF: 'neutral',
  OPERATOR_ADMIN: 'violet',
  PLATFORM_ADMIN: 'pri',
  SUPER_ADMIN: 'pri',
}

const LIFECYCLE_TONE: Record<IdentityLifecycleStatus, Tone> = {
  ACTIVE: 'good',
  ARCHIVED: 'warn',
  TOMBSTONED: 'bad',
  PURGED: 'neutral',
}

export async function UsersTable({ items }: Props) {
  const t = await getTranslations('adminUsers')
  const format = await getDashboardFormatters()

  return (
    <TableCard label={t('title')}>
      <table className="pt-tbl pt-tbl--stack pt-tbl--rows">
        <thead>
          <tr>
            <th scope="col">{t('table.user')}</th>
            <th scope="col">{t('table.role')}</th>
            <th scope="col">{t('table.status')}</th>
            <th scope="col">{t('table.operators')}</th>
            <th scope="col" className="pt-r">
              {t('table.created')}
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id}>
              <td className="pt-ref">
                <Link href={`/admin/users/${item.id}`}>{item.displayName ?? item.email}</Link>
                {item.displayName ? <span className="pt-cell-sub">{item.email}</span> : null}
              </td>
              <td data-label={t('table.role')}>
                <StatusPill tone={ROLE_TONE[item.role]} size="sm">
                  {t(`role.${item.role}`)}
                </StatusPill>
              </td>
              <td data-label={t('table.status')}>
                <div className="pt-cluster">
                  <StatusPill tone={LIFECYCLE_TONE[item.lifecycleStatus]} size="sm">
                    {t(`status.${item.lifecycleStatus}`)}
                  </StatusPill>
                  {item.anonymisedAt ? (
                    <StatusPill tone="neutral" size="sm">
                      {t('anonymised')}
                    </StatusPill>
                  ) : null}
                </div>
              </td>
              <td data-label={t('table.operators')} className="pt-wrap pt-muted">
                {item.memberships.length > 0
                  ? item.memberships.map((m) => m.operatorName).join(', ')
                  : t('table.noOperators')}
              </td>
              <td data-label={t('table.created')} className="pt-r pt-muted">
                {format.dateTime(new Date(item.createdAt), { dateStyle: 'medium' })}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </TableCard>
  )
}
