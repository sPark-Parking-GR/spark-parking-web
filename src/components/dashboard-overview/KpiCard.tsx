'use client'

import Link from 'next/link'
import { Info } from 'lucide-react'
import type { CSSProperties, ReactNode } from 'react'
import { toneClass } from '@/components/portal/tone'
import { useDashboardFormatters } from '@/lib/use-dashboard-formatters'
import { useCountUp } from './useCountUp'

export type KpiTone = 'blue' | 'violet' | 'green' | 'amber' | 'cyan'

export type KpiValue =
  | { kind: 'number'; value: number }
  | { kind: 'percent'; ratio: number }
  | { kind: 'currency'; cents: number; currency: string }
  | { kind: 'text'; text: string }

interface Props {
  label: string
  hint: string
  icon: ReactNode
  tone: KpiTone
  index: number
  href?: string
  sub?: string
  showBar?: boolean
  errorLabel?: string
  data?: KpiValue
}

function numericTarget(data: KpiValue): number {
  if (data.kind === 'number') return data.value
  if (data.kind === 'percent') return data.ratio
  if (data.kind === 'currency') return data.cents
  return 0
}

function AnimatedValue({ data }: { data: KpiValue }) {
  const f = useDashboardFormatters()
  const current = useCountUp(numericTarget(data))

  if (data.kind === 'text') return <>{data.text}</>
  if (data.kind === 'number') return <>{f.number(current)}</>
  if (data.kind === 'percent') return <>{f.percent(current)}</>
  return <>{f.money(current, data.currency)}</>
}

export function KpiCard({
  label,
  hint,
  icon,
  tone,
  index,
  href,
  sub,
  showBar,
  errorLabel,
  data,
}: Props) {
  const style = { '--i': index } as CSSProperties
  const barPct =
    data?.kind === 'percent' ? Math.round(Math.min(1, Math.max(0, data.ratio)) * 100) : 0

  return (
    <article
      className={`pt-card pt-kpi pt-rise${data ? '' : ' pt-kpi--err'}`}
      style={style}
      data-state={data ? 'data' : 'error'}
    >
      {href ? <Link href={href} className="pt-kpi__link" aria-label={label} /> : null}
      <div className="pt-kpi__top">
        <span className={`pt-tile pt-tile--sm ${toneClass(tone)}`} aria-hidden="true">
          {icon}
        </span>
        <span className="pt-kpi__lbl">{label}</span>
        <button
          type="button"
          className="pt-info"
          data-tooltip={hint}
          data-tooltip-pos="bottom"
          aria-label={hint}
        >
          <Info size={16} strokeWidth={1.8} aria-hidden="true" />
        </button>
      </div>
      <div>
        <div className="pt-kpi__val">{data ? <AnimatedValue data={data} /> : '—'}</div>
        {!data ? (
          <div className="pt-kpi__sub pt-kpi__sub--warn">{errorLabel}</div>
        ) : sub ? (
          <div className="pt-kpi__sub">{sub}</div>
        ) : showBar ? null : (
          <div className="pt-kpi__sub" />
        )}
        {showBar && data ? (
          <div className="pt-kpi__bar" aria-hidden="true">
            <i style={{ width: `${barPct}%` }} />
          </div>
        ) : null}
      </div>
    </article>
  )
}
