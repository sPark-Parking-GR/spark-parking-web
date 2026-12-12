import type { ReactElement, ReactNode } from 'react'
import { Inbox } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { StateBlock } from './portal/StateBlock'

export function EmptyState({
  title,
  message,
  icon: Icon = Inbox,
  variant = 'card',
  action,
}: {
  title: string
  message: ReactNode
  icon?: LucideIcon
  /** `card` stands alone in the page; `inset` sits inside a card, under its head. */
  variant?: 'card' | 'inset' | 'bare'
  action?: ReactNode
}): ReactElement {
  return (
    <StateBlock
      variant={variant}
      icon={<Icon size={26} strokeWidth={1.8} />}
      title={title}
      message={message}
      action={action}
    />
  )
}
