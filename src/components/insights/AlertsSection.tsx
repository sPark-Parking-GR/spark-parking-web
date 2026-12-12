import { Bell } from 'lucide-react'
import { getTranslations } from 'next-intl/server'
import { Suspense } from 'react'
import type { OperatorAlertList } from '@spark/types'
import { SectionBoundary } from '@/components/dashboard-overview/SectionBoundary'
import { SectionError } from '@/components/dashboard-overview/SectionError'
import { Card, CardHead } from '@/components/portal/Card'
import { ListSkeleton } from '@/components/Skeleton'
import { unwrap } from '@/lib/dashboard-overview-data'
import type { Settled } from '@/lib/dashboard-overview-data'
import { AlertsCard } from './AlertsCard'

async function AlertsBody({
  alerts,
  now,
}: {
  alerts: Promise<Settled<OperatorAlertList>>
  now: string
}) {
  const { items, unreadCount } = unwrap(await alerts)
  return <AlertsCard alerts={items} unreadCount={unreadCount} now={now} />
}

async function alertsShell(body: React.ReactNode) {
  const t = await getTranslations('businessInsights.alerts')
  return (
    <Card id="alerts" className="pt-sec" labelledBy="insights-alerts-title">
      <CardHead
        flat
        titleId="insights-alerts-title"
        icon={<Bell size={20} strokeWidth={1.8} />}
        tone="amber"
        title={t('title')}
      />
      <div className="pt-cbody">{body}</div>
    </Card>
  )
}

/** The alerts card, streamed on its own so a failure here leaves the rest of the page intact. */
export async function AlertsSection({
  alerts,
  now,
}: {
  alerts: Promise<Settled<OperatorAlertList>>
  now: string
}) {
  return (
    <SectionBoundary fallback={await alertsShell(<SectionError />)}>
      <Suspense fallback={await alertsShell(<ListSkeleton rows={3} />)}>
        <AlertsBody alerts={alerts} now={now} />
      </Suspense>
    </SectionBoundary>
  )
}
