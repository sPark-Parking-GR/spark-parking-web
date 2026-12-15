import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import { StatusPill } from './portal/StatusPill'
import { TableCard } from './portal/TableCard'
import type { Tone } from './portal/tone'
import { FacilityReportActions } from './FacilityReportActions'
import { getDashboardFormatters } from '@/lib/get-dashboard-formatters'
import { isKnownReportReason } from '@/lib/facility-report-schema'
import type { FacilityReport } from '@/lib/facility-report-schema'

const STATUS_TONE: Record<FacilityReport['status'], Tone> = {
  OPEN: 'warn',
  REVIEWED: 'good',
  DISMISSED: 'neutral',
}

interface Props {
  items: FacilityReport[]
  canReview: boolean
}

export async function FacilityReportsTable({ items, canReview }: Props) {
  const t = await getTranslations('adminReports')
  const format = await getDashboardFormatters()

  return (
    <TableCard label={t('title')}>
      <table className="pt-tbl pt-tbl--stack">
        <thead>
          <tr>
            <th scope="col">{t('table.facility')}</th>
            <th scope="col">{t('table.reason')}</th>
            <th scope="col">{t('table.status')}</th>
            <th scope="col" className="pt-r">
              {t('table.created')}
            </th>
            {canReview ? (
              <th scope="col" className="pt-c-actions">
                <span className="pt-sr">{t('table.actions')}</span>
              </th>
            ) : null}
          </tr>
        </thead>
        <tbody>
          {items.map((report) => (
            <tr key={report.id}>
              <td className="pt-ref">
                <Link href={`/admin/facilities/${report.facilityId}`}>{report.facilityName}</Link>
              </td>
              <td data-label={t('table.reason')} className="pt-wrap">
                {isKnownReportReason(report.reason) ? t(`reason.${report.reason}`) : report.reason}
                {report.note ? <div className="pt-small pt-muted">{report.note}</div> : null}
              </td>
              <td data-label={t('table.status')}>
                <StatusPill tone={STATUS_TONE[report.status]}>
                  {t(`status.${report.status}`)}
                </StatusPill>
              </td>
              <td data-label={t('table.created')} className="pt-r pt-muted">
                {format.dateTime(new Date(report.createdAt), {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                })}
              </td>
              {canReview ? (
                <td className="pt-c-actions">
                  <FacilityReportActions id={report.id} status={report.status} />
                </td>
              ) : null}
            </tr>
          ))}
        </tbody>
      </table>
    </TableCard>
  )
}
