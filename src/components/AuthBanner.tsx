import type { AnimationEvent, ReactNode } from 'react'
import { CircleAlert } from 'lucide-react'

interface AuthBannerProps {
  tone?: 'error' | 'warn'
  id?: string
  leaving?: boolean
  onAnimationEnd?: (event: AnimationEvent<HTMLDivElement>) => void
  children: ReactNode
}

export function AuthBanner({
  tone = 'error',
  id,
  leaving,
  onAnimationEnd,
  children,
}: AuthBannerProps) {
  return (
    <div
      id={id}
      className={`pt-note pt-note--shake pt-t-${tone === 'warn' ? 'warn' : 'bad'}${leaving ? ' pt-note--leaving' : ''}`}
      role="alert"
      onAnimationEnd={onAnimationEnd}
    >
      <CircleAlert size={18} strokeWidth={2} aria-hidden="true" />
      <div className="pt-note__body">{children}</div>
    </div>
  )
}
