import { Star } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import type { CSSProperties } from 'react'
import { formatRatingAverage, starFillPercent } from '@/lib/ratings-format'

const STAR_SLOTS = [0, 1, 2, 3, 4]

function Row() {
  return (
    <span className="pt-stars__row" aria-hidden="true">
      {STAR_SLOTS.map((slot) => (
        <Star key={slot} fill="currentColor" strokeWidth={0} />
      ))}
    </span>
  )
}

/** Five stars filled to `value` (fractions included), with the value as its accessible name. */
export function StarRating({ value, large }: { value: number | null; large?: boolean }) {
  const t = useTranslations('ratings')
  const locale = useLocale()
  return (
    <span
      className={`pt-stars${large ? ' pt-stars--lg' : ''}`}
      role="img"
      aria-label={
        value === null
          ? t('stars.none')
          : t('stars.label', { value: formatRatingAverage(value, locale) })
      }
    >
      <span className="pt-stars__base">
        <Row />
      </span>
      <span
        className="pt-stars__fill"
        style={{ '--fill': `${starFillPercent(value)}%` } as CSSProperties}
      >
        <Row />
      </span>
    </span>
  )
}
