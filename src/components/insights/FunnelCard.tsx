import { Funnel } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { CSSProperties } from 'react'
import type { InsightsFunnel } from '@spark/types'
import { Card, CardHead } from '@/components/portal/Card'
import { funnelSteps, overallConversion } from '@/lib/insights-format'
import { useDashboardFormatters } from '@/lib/use-dashboard-formatters'

/** Searches to page views to directions to bookings, each step with the share that moved on. */
export function FunnelCard({ funnel }: { funnel: InsightsFunnel }) {
  const t = useTranslations('businessInsights.funnel')
  const f = useDashboardFormatters()
  const steps = funnelSteps(funnel)
  const overall = overallConversion(funnel)

  return (
    <Card index={3} labelledBy="insights-funnel-title">
      <CardHead
        flat
        titleId="insights-funnel-title"
        icon={<Funnel size={20} strokeWidth={1.8} />}
        tone="violet"
        title={t('title')}
        sub={t('subtitle')}
      />
      <div className="pt-cbody pt-stack">
        <ul className="pt-meters pt-meters--labelled">
          {steps.map((step) => (
            <li key={step.key}>
              <span>{t(`steps.${step.key}`)}</span>
              <span className="pt-meter" aria-hidden="true">
                <i style={{ '--to': `${step.widthPercent}%` } as CSSProperties} />
              </span>
              <span>
                {f.number(step.count)}
                {step.conversion === null ? null : ` · ${f.percent(step.conversion)}`}
              </span>
            </li>
          ))}
        </ul>
        <p className="pt-muted pt-small">
          {overall === null ? t('noTraffic') : t('overall', { percent: f.percent(overall) })}
        </p>
      </div>
    </Card>
  )
}
