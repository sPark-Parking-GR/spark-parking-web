import { Flag, MapPinned, ParkingSquare, ThumbsUp, Car, Building2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { AdminFacilityStats } from '@spark/types'
import { StatCard } from '@/components/StatCard'
import { useDashboardFormatters } from '@/lib/use-dashboard-formatters'
import { BreakdownCard } from './BreakdownCard'
import { useKeyLabel } from './labels'
import { FlowColumns } from '@/components/portal/FlowColumns'

export function FacilitiesView({ stats }: { stats: AdminFacilityStats }) {
  const t = useTranslations('adminAnalytics.facilities')
  const f = useDashboardFormatters()
  const kindLabel = useKeyLabel('facilityKind')
  const outcomeLabel = useKeyLabel('parkingOutcome')
  const publishLabel = useKeyLabel('publication')
  const claimLabel = useKeyLabel('claim')
  const voteLabel = useKeyLabel('vote')

  return (
    <>
      <div className="pt-kpis" data-count={6}>
        <StatCard
          index={0}
          icon={ParkingSquare}
          tone="blue"
          label={t('kpi.total.label')}
          hint={t('kpi.total.hint')}
          value={f.number(stats.total)}
        />
        <StatCard
          index={1}
          icon={MapPinned}
          tone="green"
          label={t('kpi.published.label')}
          hint={t('kpi.published.hint')}
          value={f.number(stats.published)}
          trend={t('kpi.published.hidden', { count: f.number(stats.unpublished) })}
        />
        <StatCard
          index={2}
          icon={Building2}
          tone="violet"
          label={t('kpi.claimed.label')}
          hint={t('kpi.claimed.hint')}
          value={f.number(stats.claimed)}
          trend={t('kpi.claimed.unclaimed', { count: f.number(stats.unclaimed) })}
        />
        <StatCard
          index={3}
          icon={Flag}
          tone="amber"
          label={t('kpi.reports.label')}
          hint={t('kpi.reports.hint')}
          value={f.number(stats.reports.open)}
          trend={t('kpi.reports.created', { count: f.number(stats.reports.createdInRange) })}
        />
        <StatCard
          index={4}
          icon={ThumbsUp}
          tone="cyan"
          label={t('kpi.votes.label')}
          hint={t('kpi.votes.hint')}
          value={f.number(stats.votes.castInRange)}
        />
        <StatCard
          index={5}
          icon={Car}
          tone="green"
          label={t('kpi.sessions.label')}
          hint={t('kpi.sessions.hint')}
          value={f.number(stats.parkingSessions.inRange)}
        />
      </div>

      <FlowColumns>
        <BreakdownCard
          id="facilities-kind"
          title={t('kind.title')}
          sub={t('kind.subtitle')}
          counts={stats.byKind}
          label={kindLabel}
          index={6}
        />
        <BreakdownCard
          id="facilities-publication"
          title={t('publication.title')}
          sub={t('publication.subtitle')}
          counts={{ published: stats.published, unpublished: stats.unpublished }}
          label={publishLabel}
          index={7}
        />
        <BreakdownCard
          id="facilities-claim"
          title={t('claim.title')}
          sub={t('claim.subtitle')}
          counts={{ claimed: stats.claimed, unclaimed: stats.unclaimed }}
          label={claimLabel}
          index={8}
        />
        <BreakdownCard
          id="facilities-votes"
          title={t('votes.title')}
          sub={t('votes.subtitle')}
          counts={{ up: stats.votes.up, down: stats.votes.down }}
          label={voteLabel}
          index={9}
        />
        <BreakdownCard
          id="facilities-outcomes"
          title={t('outcomes.title')}
          sub={t('outcomes.subtitle')}
          counts={stats.parkingSessions.byOutcome}
          label={outcomeLabel}
          index={10}
        />
      </FlowColumns>
    </>
  )
}
