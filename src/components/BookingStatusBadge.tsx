import { Check, CheckCheck, Clock, RotateCcw, X } from 'lucide-react'
import type { ReactNode } from 'react'
import { StatusPill } from './portal/StatusPill'
import type { Tone } from './portal/tone'
import type { BookingStatus } from '@/lib/booking-api'

interface PillSpec {
  tone: Tone
  dot?: boolean
  icon?: ReactNode
}

const ICON_PROPS = { size: 13, strokeWidth: 2.4 } as const

const PILL_BY_STATUS: Record<BookingStatus, PillSpec> = {
  CHECKED_IN: { tone: 'good', dot: true },
  CONFIRMED: { tone: 'blue', icon: <Check {...ICON_PROPS} /> },
  CHECKED_OUT: { tone: 'neutral', icon: <CheckCheck {...ICON_PROPS} /> },
  CANCELLED: { tone: 'bad', icon: <X {...ICON_PROPS} /> },
  EXPIRED: { tone: 'bad', icon: <X {...ICON_PROPS} /> },
  PENDING_PAYMENT: { tone: 'warn', icon: <Clock {...ICON_PROPS} /> },
  REFUND_PENDING: { tone: 'warn', icon: <RotateCcw {...ICON_PROPS} /> },
  REFUNDED: { tone: 'neutral', icon: <CheckCheck {...ICON_PROPS} /> },
}

export function bookingStatusTone(status: BookingStatus): Tone {
  return PILL_BY_STATUS[status].tone
}

export function BookingStatusBadge({ status, label }: { status: BookingStatus; label: string }) {
  const pill = PILL_BY_STATUS[status]

  return (
    <StatusPill tone={pill.tone} dot={pill.dot} pulse={pill.dot} icon={pill.icon}>
      {label}
    </StatusPill>
  )
}
