import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import { getDashboardFormatters } from '@/lib/get-dashboard-formatters'
import { TableCard } from './portal/TableCard'
import { StatusPill } from './portal/StatusPill'
import { badgeTone } from './portal/tone'
import { MOBILE_STATUS_BADGE_VARIANT } from '@/lib/mobile-user-format'
import type { MobileUserSummary } from '@/lib/mobile-user-schema'

export async function MobileUsersTable({ items }: { items: MobileUserSummary[] }) {
  const t = await getTranslations('adminMobileUsers')
  const format = await getDashboardFormatters()
  const date = (iso: string) =>
    format.dateTime(new Date(iso), { dateStyle: 'medium', timeStyle: 'short' })

  return (
    <TableCard label={t('title')}>
      <table className="pt-tbl pt-tbl--stack pt-tbl--rows">
        <thead>
          <tr>
            <th scope="col">{t('table.email')}</th>
            <th scope="col">{t('table.name')}</th>
            <th scope="col">{t('table.status')}</th>
            <th scope="col">{t('table.methods')}</th>
            <th scope="col" className="pt-r">
              {t('table.bookings')}
            </th>
            <th scope="col" className="pt-r">
              {t('table.created')}
            </th>
            <th scope="col" className="pt-r">
              {t('table.lastActive')}
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id}>
              <td className="pt-ref">
                <Link href={`/admin/mobile-users/${item.id}`}>{item.email}</Link>
              </td>
              <td data-label={t('table.name')} className="pt-muted">
                {item.displayName ?? t('table.noName')}
              </td>
              <td data-label={t('table.status')}>
                <StatusPill tone={badgeTone(MOBILE_STATUS_BADGE_VARIANT[item.status])} size="sm">
                  {t(`status.${item.status}`)}
                </StatusPill>
              </td>
              <td data-label={t('table.methods')}>
                <div className="pt-cluster">
                  {item.methods.map((method) => (
                    <StatusPill key={method} tone="neutral" size="sm">
                      {t(`provider.${method}`)}
                    </StatusPill>
                  ))}
                </div>
              </td>
              <td data-label={t('table.bookings')} className="pt-r pt-num">
                {format.number(item.bookingCount)}
              </td>
              <td data-label={t('table.created')} className="pt-r pt-muted">
                {date(item.createdAt)}
              </td>
              <td data-label={t('table.lastActive')} className="pt-r pt-muted">
                {item.lastActiveAt ? date(item.lastActiveAt) : t('table.never')}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </TableCard>
  )
}
