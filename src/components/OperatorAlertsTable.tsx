import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import { BellRing } from 'lucide-react'
import { OPERATOR_ALERT_KINDS, type OperatorAlertKind } from '@spark/types'
import { DataTable } from './portal/DataTable'
import { StatusPill } from './portal/StatusPill'
import type { Tone } from './portal/tone'
import { getDashboardFormatters } from '@/lib/get-dashboard-formatters'
import type { OperatorAlertSummary } from '@/lib/operator-actions'

const SEVERITY_TONE: Record<string, Tone> = {
  info: 'pri',
  success: 'good',
  warning: 'warn',
  critical: 'bad',
}

function isKnownKind(kind: string): kind is OperatorAlertKind {
  return (OPERATOR_ALERT_KINDS as readonly string[]).includes(kind)
}

/** What the operator is being nudged about right now: alerts it has not resolved. */
export async function OperatorAlertsTable({ alerts }: { alerts: OperatorAlertSummary[] }) {
  const t = await getTranslations('onboarding.detail.alerts')
  const format = await getDashboardFormatters()

  return (
    <DataTable
      id="operator-alerts"
      title={t('title')}
      icon={<BellRing size={20} strokeWidth={1.8} />}
      tone="amber"
      rows={alerts}
      rowKey={(a) => a.id}
      empty={{ icon: <BellRing size={26} strokeWidth={1.8} />, title: t('empty') }}
      columns={[
        {
          id: 'kind',
          header: t('kind'),
          kind: 'primary',
          cell: (a) => (
            <>
              <span>{isKnownKind(a.kind) ? t(`kinds.${a.kind}`) : a.kind}</span>
              {a.facilityId ? (
                <Link className="pt-cell-sub" href={`/admin/facilities/${a.facilityId}`}>
                  {t('openFacility')}
                </Link>
              ) : null}
            </>
          ),
        },
        {
          id: 'severity',
          header: t('severity'),
          cell: (a) => (
            <StatusPill tone={SEVERITY_TONE[a.severity] ?? 'neutral'} size="sm">
              {a.severity}
            </StatusPill>
          ),
        },
        {
          id: 'read',
          header: t('read'),
          cell: (a) =>
            a.readAt ? (
              <span className="pt-muted">{t('seen')}</span>
            ) : (
              <StatusPill tone="warn" size="sm">
                {t('unseen')}
              </StatusPill>
            ),
        },
        {
          id: 'created',
          header: t('created'),
          kind: 'date',
          className: 'pt-muted',
          cell: (a) => format.dateTime(new Date(a.createdAt), { dateStyle: 'medium' }),
        },
      ]}
    />
  )
}
