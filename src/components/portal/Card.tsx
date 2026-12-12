import type { CSSProperties, ReactNode } from 'react'
import { FieldInfo } from '../FieldInfo'
import { toneClass } from './tone'
import type { Tone } from './tone'

interface CardProps {
  as?: 'section' | 'article' | 'div' | 'aside'
  /** Stagger position for the entrance rise; omit for no entrance animation. */
  index?: number
  labelledBy?: string
  label?: string
  id?: string
  busy?: boolean
  className?: string
  children: ReactNode
}

export function Card({
  as: Tag = 'section',
  index,
  labelledBy,
  label,
  id,
  busy,
  className,
  children,
}: CardProps) {
  const rise = index === undefined ? '' : ' pt-rise'
  return (
    <Tag
      id={id}
      className={`pt-card${rise}${className ? ` ${className}` : ''}`}
      style={index === undefined ? undefined : ({ '--i': index } as CSSProperties)}
      aria-labelledby={labelledBy}
      aria-label={label}
      aria-busy={busy ? true : undefined}
    >
      {children}
    </Tag>
  )
}

export function IconTile({
  tone = 'pri',
  size = 'md',
  children,
}: {
  tone?: Tone
  size?: 'md' | 'sm'
  children: ReactNode
}) {
  return (
    <span
      className={`pt-tile ${toneClass(tone)}${size === 'sm' ? ' pt-tile--sm' : ''}`}
      aria-hidden="true"
    >
      {children}
    </span>
  )
}

interface CardHeadProps {
  title: ReactNode
  titleId?: string
  sub?: ReactNode
  /** A description kept behind an info button beside the title instead of under it. */
  info?: string
  icon?: ReactNode
  tone?: Tone
  actions?: ReactNode
  /** Overview-style head: no rule underneath, smaller title, body continues below. */
  flat?: boolean
  level?: 2 | 3
}

export function CardHead({
  title,
  titleId,
  sub,
  info,
  icon,
  tone = 'blue',
  actions,
  flat,
  level = 2,
}: CardHeadProps) {
  const Heading = level === 3 ? 'h3' : 'h2'
  return (
    <div className={`pt-chead${flat ? ' pt-chead--flat' : ''}`}>
      {icon ? <IconTile tone={tone}>{icon}</IconTile> : null}
      <div className="pt-chead__grow">
        {info ? (
          <div className="pt-chead__title">
            <Heading id={titleId} tabIndex={-1}>
              {title}
            </Heading>
            <FieldInfo text={info} pos="bottom" />
          </div>
        ) : (
          <Heading id={titleId} tabIndex={-1}>
            {title}
          </Heading>
        )}
        {sub ? <p>{sub}</p> : null}
      </div>
      {actions ? <div className="pt-chead__actions">{actions}</div> : null}
    </div>
  )
}
