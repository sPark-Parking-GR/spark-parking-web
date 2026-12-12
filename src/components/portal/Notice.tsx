import { CircleAlert, CircleCheck, Info, TriangleAlert } from 'lucide-react'
import type { ReactNode } from 'react'

type NoticeTone = 'info' | 'good' | 'warn' | 'bad'

const TONE_CLASS: Record<NoticeTone, string> = {
  info: 'pt-t-pri',
  good: 'pt-t-good',
  warn: 'pt-t-warn',
  bad: 'pt-t-bad',
}

const ICON: Record<NoticeTone, ReactNode> = {
  info: <Info strokeWidth={1.8} aria-hidden="true" />,
  good: <CircleCheck strokeWidth={1.8} aria-hidden="true" />,
  warn: <TriangleAlert strokeWidth={1.8} aria-hidden="true" />,
  bad: <CircleAlert strokeWidth={1.8} aria-hidden="true" />,
}

/** Inline banner. Pass `role="alert"` for an error the person just caused. */
export function Notice({
  tone = 'info',
  title,
  role,
  children,
}: {
  tone?: NoticeTone
  title?: string
  role?: 'alert' | 'status'
  children: ReactNode
}) {
  return (
    <div className={`pt-note ${TONE_CLASS[tone]}`} role={role}>
      {ICON[tone]}
      <div className="pt-note__body">
        {title ? <b>{title}</b> : null}
        {title ? <p>{children}</p> : children}
      </div>
    </div>
  )
}
