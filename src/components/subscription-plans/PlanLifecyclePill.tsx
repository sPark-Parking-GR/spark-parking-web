import { Check, CheckCheck, X } from 'lucide-react'
import { StatusPill } from '@/components/portal/StatusPill'

export type PlanLifecycle = 'ACTIVE' | 'ARCHIVED' | 'TOMBSTONED' | 'PURGED'

export function PlanLifecyclePill({ status, label }: { status: PlanLifecycle; label: string }) {
  switch (status) {
    case 'ACTIVE':
      return (
        <StatusPill tone="good" icon={<Check size={13} strokeWidth={2.4} />}>
          {label}
        </StatusPill>
      )
    case 'TOMBSTONED':
      return (
        <StatusPill tone="bad" icon={<X size={13} strokeWidth={2.4} />}>
          {label}
        </StatusPill>
      )
    case 'ARCHIVED':
      return (
        <StatusPill tone="neutral" icon={<CheckCheck size={13} strokeWidth={2.4} />}>
          {label}
        </StatusPill>
      )
    default:
      return <StatusPill tone="neutral">{label}</StatusPill>
  }
}
