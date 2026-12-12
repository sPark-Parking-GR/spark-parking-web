import { useTranslations } from 'next-intl'
import { useDashboardFormatters } from '@/lib/use-dashboard-formatters'
import type { TopFacility } from '@/lib/analytics-api'

interface Props {
  items: TopFacility[]
  currency: string
}

export function TopFacilitiesTable({ items, currency }: Props) {
  const t = useTranslations('insights.analytics.topFacilitiesPanel.table')
  const format = useDashboardFormatters()

  return (
    <table className="pt-tbl pt-tbl--stack">
      <thead>
        <tr>
          <th scope="col">{t('facility')}</th>
          <th scope="col" className="pt-r">
            {t('bookings')}
          </th>
          <th scope="col" className="pt-r">
            {t('revenue')}
          </th>
        </tr>
      </thead>
      <tbody>
        {items.map((item) => (
          <tr key={`${item.facilityId}-${item.operatorId}`}>
            <td className="pt-ref">{item.facilityName}</td>
            <td data-label={t('bookings')} className="pt-r pt-num">
              {format.number(item.bookingCount)}
            </td>
            <td data-label={t('revenue')} className="pt-r pt-num">
              {format.money(item.netRevenueCents, currency)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
