import type { ReactNode } from 'react'
import type { CSSProperties } from 'react'
import { useTranslations } from 'next-intl'
import { Card, CardHead } from '@/components/portal/Card'
import { EmptyState } from '@/components/EmptyState'
import type { Tone } from '@/components/portal/tone'
import { useDashboardFormatters } from '@/lib/use-dashboard-formatters'

interface Props {
  id: string
  title: string
  sub?: string
  icon?: ReactNode
  tone?: Tone
  counts: Readonly<Record<string, number>>
  label: (key: string) => string
  index?: number
}

/** A keyed count (status, role, kind) as ranked meter rows with each share of the total. */
export function BreakdownCard({ id, title, sub, icon, tone, counts, label, index }: Props) {
  const t = useTranslations('adminAnalytics.common')
  const f = useDashboardFormatters()
  const rows = Object.entries(counts).sort(([, a], [, b]) => b - a)
  const total = rows.reduce((sum, [, count]) => sum + count, 0)
  const widest = rows[0]?.[1] ?? 0

  return (
    <Card index={index} labelledBy={id}>
      <CardHead flat titleId={id} title={title} sub={sub} icon={icon} tone={tone} />
      <div className="pt-cbody">
        {total <= 0 ? (
          <EmptyState variant="bare" title={t('noData')} message={t('noDataMessage')} />
        ) : (
          <ul className="pt-meters pt-meters--labelled">
            {rows.map(([key, count]) => (
              <li key={key}>
                <span>{label(key)}</span>
                <span className="pt-meter" aria-hidden="true">
                  <i
                    style={
                      { '--to': `${widest > 0 ? (count / widest) * 100 : 0}%` } as CSSProperties
                    }
                  />
                </span>
                <span>
                  {f.number(count)} · {f.percent(count / total)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  )
}
