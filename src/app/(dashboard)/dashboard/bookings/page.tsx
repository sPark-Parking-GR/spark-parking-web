import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import { PageHeader } from '@/components/PageHeader'
import { EmptyState } from '@/components/EmptyState'
import { BookingTable } from '@/components/BookingTable'
import { SearchInput } from '@/components/SearchInput'
import { Pagination } from '@/components/Pagination'
import { Tabs } from '@/components/portal/Tabs'
import { Toolbar } from '@/components/portal/Toolbar'
import { listBookings } from '@/lib/booking-api'
import { BOOKING_STATUS_FILTERS, parseBookingStatus } from '@/lib/booking-format'
import { buildQuery, loadPage, requireBillingAccess, requireSession } from '@/lib/dal'

const PAGE_SIZE = 20
const BOOKINGS_PATH = '/dashboard/bookings'

interface PageProps {
  searchParams: Promise<{ status?: string; q?: string; skip?: string }>
}

export default async function BookingsPage({ searchParams }: PageProps) {
  await requireBillingAccess(await requireSession())

  const t = await getTranslations('bookings')
  const params = await searchParams
  const status = parseBookingStatus(params.status)
  const q = params.q?.trim() ?? ''
  const skip = Math.max(0, parseInt(params.skip ?? '0', 10) || 0)

  const { items, total } = await loadPage(
    () =>
      listBookings({
        skip,
        take: PAGE_SIZE,
        ...(status ? { status } : {}),
        ...(q ? { q } : {}),
      }),
    { redirects: { 403: '/dashboard' } },
  )

  const buildHref = (nextSkip: number) => buildQuery(BOOKINGS_PATH, { status, q, skip: nextSkip })
  const filtered = Boolean(q || status)

  return (
    <div className="pt-page">
      <PageHeader title={t('title')} description={t('description')} />

      <Tabs
        label={t('title')}
        items={BOOKING_STATUS_FILTERS.map((f) => ({
          href: buildQuery(BOOKINGS_PATH, { status: f.value, q }),
          label: t(f.labelKey),
          active: f.value === status,
        }))}
      />

      <Toolbar count={t('count', { count: total })}>
        <SearchInput placeholder={t('searchPlaceholder')} />
      </Toolbar>

      {items.length === 0 ? (
        <EmptyState
          title={t('empty.title')}
          message={filtered ? t('empty.filtered') : t('empty.default')}
          action={
            filtered ? (
              <Link href={BOOKINGS_PATH} className="pt-btn pt-btn--sm">
                {t('empty.clear')}
              </Link>
            ) : undefined
          }
        />
      ) : (
        <>
          <BookingTable items={items} />
          <Pagination skip={skip} take={PAGE_SIZE} total={total} buildHref={buildHref} />
        </>
      )}
    </div>
  )
}
