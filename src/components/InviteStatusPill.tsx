import { Check, CheckCheck, Clock, X } from 'lucide-react'
import type { ReactNode } from 'react'
import { StatusPill } from './portal/StatusPill'
import type { Tone } from './portal/tone'

export type InviteStatusValue = 'PENDING' | 'ACCEPTED' | 'EXPIRED' | 'REVOKED'

const PILL: Record<InviteStatusValue, { tone: Tone; icon: ReactNode }> = {
  PENDING: { tone: 'warn', icon: <Clock size={13} strokeWidth={2.4} /> },
  ACCEPTED: { tone: 'good', icon: <Check size={13} strokeWidth={2.4} /> },
  EXPIRED: { tone: 'neutral', icon: <CheckCheck size={13} strokeWidth={2.4} /> },
  REVOKED: { tone: 'bad', icon: <X size={13} strokeWidth={2.4} /> },
}

export const INVITE_DATE_FORMAT = {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
} as const

export function InviteStatusPill({ status, label }: { status: InviteStatusValue; label: string }) {
  const { tone, icon } = PILL[status]
  return (
    <StatusPill tone={tone} icon={icon}>
      {label}
    </StatusPill>
  )
}
