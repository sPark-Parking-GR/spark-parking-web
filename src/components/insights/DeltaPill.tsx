import { ArrowDown, ArrowUp, Minus, Sparkles } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { StatusPill } from '@/components/portal/StatusPill'
import { formatDeltaPercent } from '@/lib/insights-format'
import type { Delta } from '@/lib/insights-format'

const ICON = { size: 13, strokeWidth: 2.4 }

/** A change against an earlier period; says nothing when there was nothing to compare with. */
export function DeltaPill({ delta }: { delta: Delta }) {
  const t = useTranslations('businessInsights.delta')
  const locale = useLocale()
  const percent = formatDeltaPercent(delta, locale)

  switch (delta.kind) {
    case 'none':
      return null
    case 'new':
      return (
        <StatusPill tone="blue" size="sm" icon={<Sparkles {...ICON} />}>
          {t('new')}
        </StatusPill>
      )
    case 'flat':
      return (
        <StatusPill tone="neutral" size="sm" icon={<Minus {...ICON} />}>
          {t('flat')}
        </StatusPill>
      )
    case 'up':
      return (
        <StatusPill tone="good" size="sm" icon={<ArrowUp {...ICON} />}>
          <span className="pt-sr">{t('up')} </span>
          {percent}
        </StatusPill>
      )
    case 'down':
      return (
        <StatusPill tone="bad" size="sm" icon={<ArrowDown {...ICON} />}>
          <span className="pt-sr">{t('down')} </span>
          {percent}
        </StatusPill>
      )
  }
}
