import Link from 'next/link'
import { Info } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { CSSProperties, ReactNode } from 'react'
import { toneClass } from './portal/tone'
import type { Tone } from './portal/tone'

export type StatTone = 'primary' | 'success' | 'warning' | 'neutral' | 'error' | Tone

const LEGACY_TONE: Record<string, Tone> = {
  primary: 'blue',
  success: 'green',
  warning: 'amber',
  error: 'bad',
}

/** KPI tile (`.pt-kpi`); place inside `.pt-kpis` with `data-count`. */
export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = 'primary',
  index = 0,
  trend,
  href,
  warn,
}: {
  label: string
  value: ReactNode
  hint?: string
  icon?: LucideIcon
  tone?: StatTone
  index?: number
  trend?: ReactNode
  /** Makes the whole tile a link (the info button stays clickable above it). */
  href?: string
  /** Shows `trend` in the warning colour, e.g. "Couldn't load". */
  warn?: boolean
}) {
  const resolved = LEGACY_TONE[tone] ?? (tone as Tone)

  return (
    <article
      className={`pt-card pt-kpi pt-rise${warn ? ' pt-kpi--err' : ''}`}
      style={{ '--i': index } as CSSProperties}
    >
      {href ? <Link href={href} className="pt-kpi__link" aria-label={label} /> : null}
      <div className="pt-kpi__top">
        {Icon ? (
          <span className={`pt-tile pt-tile--sm ${toneClass(resolved)}`} aria-hidden="true">
            <Icon size={19} strokeWidth={1.8} />
          </span>
        ) : null}
        <span className="pt-kpi__lbl">{label}</span>
        {hint ? (
          <button
            type="button"
            className="pt-info"
            data-tooltip={hint}
            data-tooltip-pos="bottom"
            aria-label={hint}
          >
            <Info size={16} strokeWidth={1.8} aria-hidden="true" />
          </button>
        ) : null}
      </div>
      <div>
        <div className="pt-kpi__val">{value}</div>
        <div className={`pt-kpi__sub${warn ? ' pt-kpi__sub--warn' : ''}`}>{trend}</div>
      </div>
    </article>
  )
}
