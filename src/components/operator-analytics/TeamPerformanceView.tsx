import { useTranslations } from 'next-intl'
import { TEAM_ACTIVITY_KINDS } from '@spark/types'
import type { TeamPerformance } from '@spark/types'
import { EmptyState } from '@/components/EmptyState'
import { TableCard } from '@/components/portal/TableCard'
import { useDashboardFormatters } from '@/lib/use-dashboard-formatters'
import { ActivityKpis } from './ActivityKpis'
import { ActivitySeries } from './ActivitySeries'

/** Owner view: the whole team's counts, the daily series and one row per member. */
export function TeamPerformanceView({ performance }: { performance: TeamPerformance }) {
  const t = useTranslations('operatorAnalytics')
  const tKinds = useTranslations('operatorAnalytics.kpi')
  const f = useDashboardFormatters()
  const members = [...performance.members].sort((a, b) => b.total - a.total)

  return (
    <>
      <ActivityKpis counts={performance.totals} />
      <ActivitySeries id="team-activity-series" series={performance.series} />

      <TableCard title={t('members.title')} titleId="team-members" sub={t('members.subtitle')}>
        {members.length === 0 ? (
          <EmptyState
            variant="inset"
            title={t('members.emptyTitle')}
            message={t('members.emptyMessage')}
          />
        ) : (
          <table className="pt-tbl pt-tbl--stack">
            <thead>
              <tr>
                <th scope="col">{t('members.cols.member')}</th>
                <th scope="col" className="pt-c-opt">
                  {t('members.cols.role')}
                </th>
                {TEAM_ACTIVITY_KINDS.map((kind) => (
                  <th key={kind} scope="col" className="pt-r pt-c-opt">
                    {tKinds(`${kind}.label`)}
                  </th>
                ))}
                <th scope="col" className="pt-r">
                  {t('members.cols.total')}
                </th>
                <th scope="col">{t('members.cols.lastActive')}</th>
              </tr>
            </thead>
            <tbody>
              {members.map((member) => (
                <tr key={member.userId}>
                  <td className="pt-ref">{member.name ?? t('members.unnamed')}</td>
                  <td data-label={t('members.cols.role')} className="pt-c-opt">
                    {t(`members.roles.${member.memberRole}`)}
                  </td>
                  {TEAM_ACTIVITY_KINDS.map((kind) => (
                    <td
                      key={kind}
                      data-label={tKinds(`${kind}.label`)}
                      className="pt-r pt-num pt-c-opt"
                    >
                      {f.number(member.counts[kind])}
                    </td>
                  ))}
                  <td data-label={t('members.cols.total')} className="pt-r pt-num">
                    {f.number(member.total)}
                  </td>
                  <td data-label={t('members.cols.lastActive')}>
                    {member.lastActiveAt ? (
                      <time dateTime={member.lastActiveAt}>
                        {f.dateTime(member.lastActiveAt, {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })}
                      </time>
                    ) : (
                      t('members.never')
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </TableCard>
    </>
  )
}
