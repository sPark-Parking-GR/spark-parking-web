import Link from 'next/link'
import { MapPin } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { BookingStatusBadge } from '@/components/BookingStatusBadge'
import { maskAccessCode } from '@/lib/access-code'
import type { BookingListItem, BookingStatus } from '@/lib/booking-api'
import { useDashboardFormatters } from '@/lib/use-dashboard-formatters'
import { titleCase } from '@/lib/booking-format'

const LABEL_BY_STATUS: Record<BookingStatus, string> = {
  CHECKED_IN: 'active',
  CONFIRMED: 'confirmed',
  CHECKED_OUT: 'completed',
  CANCELLED: 'cancelled',
  EXPIRED: 'expired',
  PENDING_PAYMENT: 'pending',
  REFUND_PENDING: 'refundPending',
  REFUNDED: 'refunded',
}

interface Props {
  items: BookingListItem[]
  basePath: string
  now?: Date
}

const TIME: Intl.DateTimeFormatOptions = { hour: '2-digit', minute: '2-digit' }
const DAY: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }

function dayKey(date: Date): string {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`
}

export function RecentBookings({ items, basePath, now = new Date() }: Props) {
  const t = useTranslations('overview.recentBookings')
  const tStatus = useTranslations('overview.status')
  const f = useDashboardFormatters()
  const yesterday = new Date(now)
  yesterday.setDate(now.getDate() - 1)

  const when = (item: BookingListItem): string => {
    const start = new Date(item.startsAt)
    const key = dayKey(start)
    const label =
      key === dayKey(now)
        ? t('today')
        : key === dayKey(yesterday)
          ? t('yesterday')
          : f.dateTime(start, DAY)
    return `${label} · ${f.dateTime(start, TIME)}–${f.dateTime(item.endsAt, TIME)}`
  }
  const amount = (item: BookingListItem) =>
    f.money(item.finalPriceCents ?? item.quotedPriceCents, item.currency)

  const status = (item: BookingListItem) => (
    <BookingStatusBadge status={item.status} label={tStatus(LABEL_BY_STATUS[item.status])} />
  )

  return (
    <div className="pt-tblwrap">
      <table className="pt-tbl pt-tbl--swap pt-rise" data-view="table">
        <thead>
          <tr>
            <th scope="col">{t('columns.booking')}</th>
            <th scope="col">{t('columns.facility')}</th>
            <th scope="col" className="pt-c-opt">
              {t('columns.vehicle')}
            </th>
            <th scope="col" className="pt-r">
              {t('columns.when')}
            </th>
            <th scope="col" className="pt-r">
              {t('columns.amount')}
            </th>
            <th scope="col">{t('columns.status')}</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id}>
              <td className="pt-ref">
                <Link href={`${basePath}/${item.id}`}>{maskAccessCode(item.accessCode)}</Link>
                <span className="pt-plate">{item.vehiclePlate}</span>
              </td>
              <td>{item.facility.name}</td>
              <td className="pt-c-opt">{titleCase(item.vehicleType)}</td>
              <td className="pt-r">{when(item)}</td>
              <td className="pt-r pt-num">{amount(item)}</td>
              <td>{status(item)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <ul className="pt-list" data-view="list">
        {items.map((item, i) => (
          <li key={item.id} className="pt-rise" style={{ ['--i' as string]: i }}>
            <span className="pt-list__ic" aria-hidden="true">
              <MapPin size={20} strokeWidth={1.8} />
            </span>
            <div className="pt-list__main">
              <Link href={`${basePath}/${item.id}`} className="pt-list__title">
                {item.facility.name}
              </Link>
              <span className="pt-list__sub">
                {maskAccessCode(item.accessCode)} · {when(item)}
              </span>
            </div>
            <div className="pt-list__end">
              <b>{amount(item)}</b>
              {status(item)}
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
