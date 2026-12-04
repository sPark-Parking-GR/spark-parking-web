import type { ReactNode } from 'react'

interface Props {
  tone?: 'empty' | 'error'
  icon: ReactNode
  title: string
  message?: ReactNode
  /** `inset` sits under a card head; `card` stands in for a whole card; `bare` is unframed. */
  variant?: 'inset' | 'card' | 'bare'
  /** Shrinks the icon tile, for states inside small cards. */
  compact?: boolean
  /** The primary way out of an empty state: a `pt-btn` link or button. Omit it when the person cannot take it. */
  action?: ReactNode
  children?: ReactNode
}

export function StateBlock({
  tone = 'empty',
  icon,
  title,
  message,
  variant = 'inset',
  compact,
  action,
  children,
}: Props) {
  const block = (
    <div
      className={`pt-state pt-rise${tone === 'error' ? ' pt-state--err' : ''}${variant === 'inset' ? ' pt-state--inset' : ''}`}
      role={tone === 'error' ? 'alert' : 'status'}
    >
      <span className={`pt-state__ic${compact ? ' pt-state__ic--sm' : ''}`} aria-hidden="true">
        {icon}
      </span>
      <b>{title}</b>
      {message ? <p>{message}</p> : null}
      {action}
      {children}
    </div>
  )

  return variant === 'card' ? <div className="pt-card pt-statecard">{block}</div> : block
}
