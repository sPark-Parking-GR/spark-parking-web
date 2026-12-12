import { Ban, Building2, LogIn, LogOut, MessageSquare, Receipt, RotateCcw } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { TEAM_ACTIVITY_KINDS } from '@spark/types'
import type { TeamActivityCounts, TeamActivityKind } from '@spark/types'
import { StatCard } from '@/components/StatCard'
import type { StatTone } from '@/components/StatCard'
import { useDashboardFormatters } from '@/lib/use-dashboard-formatters'

const TILES: Record<TeamActivityKind, { icon: LucideIcon; tone: StatTone }> = {
  checkIns: { icon: LogIn, tone: 'green' },
  checkOuts: { icon: LogOut, tone: 'blue' },
  cancellations: { icon: Ban, tone: 'amber' },
  refunds: { icon: RotateCcw, tone: 'amber' },
  reviewReplies: { icon: MessageSquare, tone: 'violet' },
  facilityEdits: { icon: Building2, tone: 'cyan' },
  tariffEdits: { icon: Receipt, tone: 'cyan' },
}

/** One tile per kind of action the API counts. */
export function ActivityKpis({ counts }: { counts: TeamActivityCounts }) {
  const t = useTranslations('operatorAnalytics.kpi')
  const f = useDashboardFormatters()

  return (
    <section className="pt-kpis" aria-label={t('region')} data-count={TEAM_ACTIVITY_KINDS.length}>
      {TEAM_ACTIVITY_KINDS.map((kind, index) => (
        <StatCard
          key={kind}
          index={index}
          icon={TILES[kind].icon}
          tone={TILES[kind].tone}
          label={t(`${kind}.label`)}
          hint={t(`${kind}.hint`)}
          value={f.number(counts[kind])}
        />
      ))}
    </section>
  )
}
