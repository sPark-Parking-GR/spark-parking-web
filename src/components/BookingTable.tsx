import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import { BookingActionButton } from './BookingActionButton'
import { BookingStatusBadge } from './BookingStatusBadge'
import { TableCard } from './portal/TableCard'
import { STATUS_BADGE, formatBookingDate, titleCase } from '@/lib/booking-format'
import { getDashboardFormatters } from '@/lib/get-dashboard-formatters'
import { maskAccessCode } from '@/lib/access-code'
import type { BookingListItem } from '@/lib/booking-api'

interface Props {
  items: BookingListItem[]
  basePath?: string
}

export async function BookingTable({ items, basePath = '/dashboard/bookings' }: Props) {
  const t = await getTranslations('bookings')
  const format = await getDashboardFormatters()

  return (
    <TableCard label={t('title')}>
      <table className="pt-tbl pt-tbl--stack">
        <thead>
          <tr>
            <th scope="col">{t('table.accessCode')}</th>
            <th scope="col">{t('table.facility')}</th>
            <th scope="col">{t('table.vehicle')}</th>
            <th scope="col" className="pt-r">
              {t('table.window')}
            </th>
            <th scope="col" className="pt-r">
              {t('table.price')}
            </th>
            <th scope="col">{t('table.status')}</th>
            <th scope="col" className="pt-c-actions">
              <span className="pt-sr">{t('table.action')}</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => {
            const price = item.finalPriceCents ?? item.quotedPriceCents
            return (
              <tr key={item.id}>
                <td className="pt-ref">
                  <Link href={`${basePath}/${item.id}`} className="pt-mono">
                    {maskAccessCode(item.accessCode)}
                  </Link>
                  <span className="pt-plate">{item.vehiclePlate}</span>
                </td>
                <td data-label={t('table.facility')}>{item.facility.name}</td>
                <td data-label={t('table.vehicle')} className="pt-muted">
                  {titleCase(item.vehicleType)}
                </td>
                <td data-label={t('table.window')} className="pt-r pt-wrap pt-muted">
                  {formatBookingDate(item.startsAt, format)} →{' '}
                  {formatBookingDate(item.endsAt, format)}
                </td>
                <td data-label={t('table.price')} className="pt-r pt-num">
                  {format.money(price, item.currency)}
                </td>
                <td data-label={t('table.status')}>
                  <BookingStatusBadge
                    status={item.status}
                    label={t(STATUS_BADGE[item.status].labelKey)}
                  />
                </td>
                <td className="pt-c-actions">
                  {item.status === 'CONFIRMED' ? (
                    <BookingActionButton id={item.id} kind="check-in" />
                  ) : item.status === 'CHECKED_IN' ? (
                    <BookingActionButton id={item.id} kind="check-out" />
                  ) : (
                    <span className="pt-dim" aria-hidden="true">
                      —
                    </span>
                  )}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </TableCard>
  )
}
