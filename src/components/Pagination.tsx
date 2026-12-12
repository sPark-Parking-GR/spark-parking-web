import Link from 'next/link'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useDashboardFormatters } from '@/lib/use-dashboard-formatters'

interface Props {
  skip: number
  take: number
  total: number
  buildHref: (skip: number) => string
  sticky?: boolean
}

export function Pagination({ skip, take, total, buildHref, sticky = false }: Props) {
  const t = useTranslations('portal.pagination')
  const format = useDashboardFormatters()

  if (total <= take) return null

  const hasPrev = skip > 0
  const hasNext = skip + take < total
  const from = skip + 1
  const to = Math.min(skip + take, total)

  const prev = (
    <>
      <ChevronLeft size={16} strokeWidth={1.8} aria-hidden="true" />
      {t('previous')}
    </>
  )
  const next = (
    <>
      {t('next')}
      <ChevronRight size={16} strokeWidth={1.8} aria-hidden="true" />
    </>
  )

  return (
    <nav className={`pt-pager${sticky ? ' pt-pager--sticky' : ''}`} aria-label={t('label')}>
      {hasPrev ? (
        <Link href={buildHref(Math.max(0, skip - take))} className="pt-btn" rel="prev">
          {prev}
        </Link>
      ) : (
        <span className="pt-btn" aria-disabled="true">
          {prev}
        </span>
      )}
      <span className="pt-pager__info">
        {t('range', {
          from: format.number(from),
          to: format.number(to),
          total: format.number(total),
        })}
      </span>
      {hasNext ? (
        <Link href={buildHref(skip + take)} className="pt-btn" rel="next">
          {next}
        </Link>
      ) : (
        <span className="pt-btn" aria-disabled="true">
          {next}
        </span>
      )}
    </nav>
  )
}
