import { CircleCheck, Sparkles, UserRound, Users } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { AdminUserStats } from '@spark/types'
import { StatCard } from '@/components/StatCard'
import { useDashboardFormatters } from '@/lib/use-dashboard-formatters'
import { BreakdownCard } from './BreakdownCard'
import { DailyLineChart } from './DailyLineChart'
import { DeltaTrend } from './DeltaTrend'
import { useKeyLabel } from './labels'
import { FlowColumns } from '@/components/portal/FlowColumns'

export function UsersView({ stats }: { stats: AdminUserStats }) {
  const t = useTranslations('adminAnalytics.users')
  const f = useDashboardFormatters()
  const statusLabel = useKeyLabel('riderStatus')
  const roleLabel = useKeyLabel('role')
  const operatorLabel = useKeyLabel('operatorStatus')
  const { riders, activeRiders } = stats

  const signUps = stats.signUpSeries.map((p) => ({ day: p.day, signUps: p.value }))
  const active = stats.activeSeries.map((p) => ({ day: p.day, active: p.value }))

  return (
    <>
      <div className="pt-kpis" data-count={6}>
        <StatCard
          index={0}
          icon={Users}
          tone="blue"
          label={t('kpi.riders.label')}
          hint={t('kpi.riders.hint')}
          value={f.number(riders.total)}
        />
        <StatCard
          index={1}
          icon={Sparkles}
          tone="green"
          label={t('kpi.newRiders.label')}
          hint={t('kpi.newRiders.hint')}
          value={f.number(riders.newInRange)}
          trend={<DeltaTrend current={riders.newInRange} previous={riders.newInPreviousRange} />}
        />
        <StatCard
          index={2}
          icon={UserRound}
          tone="cyan"
          label={t('kpi.daily.label')}
          hint={t('kpi.daily.hint')}
          value={f.number(activeRiders.daily)}
        />
        <StatCard
          index={3}
          icon={UserRound}
          tone="cyan"
          label={t('kpi.weekly.label')}
          hint={t('kpi.weekly.hint')}
          value={f.number(activeRiders.weekly)}
        />
        <StatCard
          index={4}
          icon={UserRound}
          tone="violet"
          label={t('kpi.monthly.label')}
          hint={t('kpi.monthly.hint')}
          value={f.number(activeRiders.monthly)}
        />
        <StatCard
          index={5}
          icon={CircleCheck}
          tone="amber"
          label={t('kpi.verified.label')}
          hint={t('kpi.verified.hint')}
          value={f.number(riders.emailVerified)}
          trend={
            riders.total > 0
              ? t('kpi.verified.share', { percent: f.percent(riders.emailVerified / riders.total) })
              : undefined
          }
        />
      </div>

      <div className="pt-halves">
        <DailyLineChart
          id="users-signups"
          title={t('signUps.title')}
          sub={t('signUps.subtitle')}
          series={[{ key: 'signUps', label: t('signUps.series') }]}
          points={signUps}
          index={6}
        />
        <DailyLineChart
          id="users-active"
          title={t('active.title')}
          sub={t('active.subtitle')}
          series={[{ key: 'active', label: t('active.series') }]}
          points={active}
          index={7}
        />
      </div>

      <FlowColumns>
        <BreakdownCard
          id="users-status"
          title={t('status.title')}
          sub={t('status.subtitle')}
          counts={riders.byStatus}
          label={statusLabel}
          index={8}
        />
        <BreakdownCard
          id="users-roles"
          title={t('roles.title')}
          sub={t('roles.subtitle')}
          counts={stats.portalAccounts.byRole}
          label={roleLabel}
          index={9}
        />
        <BreakdownCard
          id="users-operators"
          title={t('operators.title')}
          sub={t('operators.subtitle', {
            total: f.number(stats.operators.total),
            added: f.number(stats.operators.newInRange),
          })}
          counts={stats.operators.byStatus}
          label={operatorLabel}
          index={10}
        />
      </FlowColumns>
    </>
  )
}
