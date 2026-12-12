import {
  Clock,
  EyeOff,
  Gauge,
  MessageSquareReply,
  ShieldAlert,
  Star,
  Tags,
  TrendingDown,
  TrendingUp,
  Trophy,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { OperatorAlertKind, OperatorAlertSeverity } from '@spark/types'
import type { Tone } from '@/components/portal/tone'

export const ALERT_ICONS: Record<OperatorAlertKind, LucideIcon> = {
  LOW_REVIEW: Star,
  RATING_DROP: TrendingDown,
  VIEWS_DROP: TrendingDown,
  VIEWS_UP: TrendingUp,
  MILESTONE: Trophy,
  TRIAL_ENDING: Clock,
  TRIAL_EXPIRED: Clock,
  QUOTA_REACHED: Gauge,
  PENDING_VERIFICATION: ShieldAlert,
  FACILITY_UNPUBLISHED: EyeOff,
  NO_TARIFF: Tags,
  REVIEW_EDITED_AFTER_REPLY: MessageSquareReply,
}

export const ALERT_TONES: Record<OperatorAlertSeverity, Tone> = {
  info: 'blue',
  success: 'good',
  warning: 'warn',
  critical: 'bad',
}
