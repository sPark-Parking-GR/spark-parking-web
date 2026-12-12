import { Check } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { StatusPill } from '@/components/portal/StatusPill'
import type { Tone } from '@/components/portal/tone'
import { KIND_META } from '@/lib/facility-display'
import type { FacilityKind } from '@/lib/api'

const KIND_TONE: Record<FacilityKind, Tone> = {
  BUSINESS: 'blue',
  FREE_PUBLIC: 'green',
  RESTRICTED: 'amber',
  UNKNOWN: 'neutral',
}

export function KindPill({ kind, size }: { kind: FacilityKind; size?: 'sm' | 'md' }) {
  const t = useTranslations('facilities')
  return (
    <StatusPill tone={KIND_TONE[kind]} size={size}>
      {t(KIND_META[kind].labelKey)}
    </StatusPill>
  )
}

export function ActivePill({ active, size }: { active: boolean; size?: 'sm' | 'md' }) {
  const t = useTranslations('facilities')
  return active ? (
    <StatusPill tone="good" size={size} icon={<Check size={13} strokeWidth={2.4} />}>
      {t('status.active')}
    </StatusPill>
  ) : (
    <StatusPill tone="neutral" size={size}>
      {t('status.inactive')}
    </StatusPill>
  )
}

export function PublishedPill({ published, size }: { published: boolean; size?: 'sm' | 'md' }) {
  const t = useTranslations('facilities')
  return published ? (
    <StatusPill tone="good" size={size} icon={<Check size={13} strokeWidth={2.4} />}>
      {t('status.published')}
    </StatusPill>
  ) : (
    <StatusPill tone="neutral" size={size}>
      {t('status.unpublished')}
    </StatusPill>
  )
}
