import type { ReactNode } from 'react'
import { toneClass } from './tone'
import type { Tone } from './tone'

interface Props {
  tone: Tone
  /** Decorative icon (lucide at size 13, strokeWidth 2.4); ignored when `dot` is set. */
  icon?: ReactNode
  /** A coloured dot instead of an icon; `pulse` makes it ping, for live states. */
  dot?: boolean
  pulse?: boolean
  size?: 'md' | 'sm'
  children: ReactNode
}

export function StatusPill({ tone, icon, dot, pulse, size = 'md', children }: Props) {
  return (
    <span className={`pt-pill ${toneClass(tone)}${size === 'sm' ? ' pt-pill--sm' : ''}`}>
      {dot ? (
        <span className={`pt-pill__dot${pulse ? ' pt-pill__dot--pulse' : ''}`} aria-hidden="true" />
      ) : icon ? (
        <span aria-hidden="true" style={{ display: 'contents' }}>
          {icon}
        </span>
      ) : null}
      {children}
    </span>
  )
}
