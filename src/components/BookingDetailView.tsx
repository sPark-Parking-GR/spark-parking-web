import { Banknote, History, Ticket } from 'lucide-react'
import { getTranslations } from 'next-intl/server'
import { PageHeader } from './PageHeader'
import { BookingStatusBadge, bookingStatusTone } from './BookingStatusBadge'
import { CancelBookingButton } from './CancelBookingButton'
import { Card, CardHead } from './portal/Card'
import { KeyValueGrid } from './portal/KeyValueGrid'
import { STATUS_BADGE, formatBookingDate, shortId, titleCase } from '@/lib/booking-format'
import { getDashboardFormatters } from '@/lib/get-dashboard-formatters'
import type { BookingDetail, BookingStatus } from '@/lib/booking-api'

const CANCELLABLE_STATUSES: BookingStatus[] = ['PENDING_PAYMENT', 'CONFIRMED', 'REFUND_PENDING']

interface Props {
  booking: BookingDetail
  backHref: string
}

export async function BookingDetailView({ booking, backHref }: Props) {
  const t = await getTranslations('bookings')
  const format = await getDashboardFormatters()

  const adjustment = booking.priceAdjustmentCents

  return (
    <div className="pt-page">
      <PageHeader
        crumbs={[{ label: t('detail.crumb'), href: backHref }, { label: booking.accessCode }]}
        title={booking.accessCode}
        description={booking.facility.name}
        titleAccessory={
          <BookingStatusBadge
            status={booking.status}
            label={t(STATUS_BADGE[booking.status].labelKey)}
          />
        }
        actions={
          CANCELLABLE_STATUSES.includes(booking.status) ? (
            <CancelBookingButton id={booking.id} />
          ) : undefined
        }
      />

      <div className="pt-split">
        <div className="pt-sticky">
          <Card index={0} labelledBy="booking-overview">
            <CardHead
              titleId="booking-overview"
              icon={<Ticket size={20} strokeWidth={1.8} />}
              tone="green"
              title={t('detail.sections.overview')}
            />
            <div className="pt-cbody">
              <KeyValueGrid
                items={[
                  {
                    label: t('detail.fields.facility'),
                    value: (
                      <>
                        {booking.facility.name}
                        <span className="pt-muted"> · {booking.facility.address}</span>
                      </>
                    ),
                    wide: true,
                  },
                  {
                    label: t('detail.fields.customer'),
                    value: <span className="pt-mono">{booking.userId}</span>,
                    wide: true,
                  },
                  {
                    label: t('detail.fields.vehicle'),
                    value: (
                      <>
                        <span className="pt-plate">{booking.vehiclePlate}</span>{' '}
                        {titleCase(booking.vehicleType)}
                      </>
                    ),
                    wide: true,
                  },
                  {
                    label: t('detail.fields.window'),
                    value: `${formatBookingDate(booking.startsAt, format)} → ${formatBookingDate(booking.endsAt, format)}`,
                    wide: true,
                  },
                  {
                    label: t('detail.fields.accessCode'),
                    value: <span className="pt-mono">{booking.accessCode}</span>,
                    wide: true,
                  },
                ]}
              />
            </div>
          </Card>
        </div>

        <div className="pt-col">
          <Card index={1} labelledBy="booking-payment">
            <CardHead
              titleId="booking-payment"
              icon={<Banknote size={20} strokeWidth={1.8} />}
              tone="amber"
              title={t('detail.sections.payment')}
              sub={t(`detail.payment.${booking.status}`)}
            />
            <div className="pt-cbody">
              <KeyValueGrid
                columns={3}
                items={[
                  {
                    label: t('detail.fields.quotedPrice'),
                    value: (
                      <span className="pt-num">
                        {format.money(booking.quotedPriceCents, booking.currency)}
                      </span>
                    ),
                  },
                  {
                    label: t('detail.fields.finalPrice'),
                    value:
                      booking.finalPriceCents !== null ? (
                        <span className="pt-num">
                          {format.money(booking.finalPriceCents, booking.currency)}
                        </span>
                      ) : (
                        '—'
                      ),
                  },
                  {
                    label: t('detail.fields.adjustment'),
                    value: adjustment ? (
                      <span className="pt-num">
                        {`${adjustment > 0 ? '+' : ''}${format.money(adjustment, booking.currency)}`}
                      </span>
                    ) : (
                      t('detail.noAdjustment')
                    ),
                  },
                ]}
              />
            </div>
          </Card>

          <Card index={2} labelledBy="booking-timeline">
            <CardHead
              titleId="booking-timeline"
              icon={<History size={20} strokeWidth={1.8} />}
              tone="violet"
              title={t('detail.sections.timeline')}
            />
            <div className="pt-cbody">
              {booking.statusHistory.length === 0 ? (
                <p className="pt-muted">{t('detail.timeline.empty')}</p>
              ) : (
                <ol className="pt-timeline">
                  {booking.statusHistory.map((entry) => (
                    <li key={entry.id} className={`pt-t-${bookingStatusTone(entry.status)}`}>
                      <b>{t(STATUS_BADGE[entry.status].labelKey)}</b>
                      <small>
                        {formatBookingDate(entry.changedAt, format)}
                        {' · '}
                        {entry.changedBy
                          ? t('detail.timeline.changedBy', { id: shortId(entry.changedBy) })
                          : t('detail.timeline.automatic')}
                        {entry.note ? ` · ${entry.note}` : ''}
                      </small>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}
