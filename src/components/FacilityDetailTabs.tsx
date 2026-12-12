'use client'

import { usePathname, useSearchParams } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { Tabs } from '@/components/portal/Tabs'

interface Props {
  active: string
  showManagers?: boolean
  /** Operator view: the facility's ratings overview. */
  showRatings?: boolean
  /** Platform view: the facility's reviews, with moderation. */
  showReviews?: boolean
}

export function FacilityDetailTabs({ active, showManagers, showRatings, showReviews }: Props) {
  const t = useTranslations('facilities')
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const hrefFor = (tab: string) => {
    const params = new URLSearchParams(searchParams)
    if (tab === 'overview') params.delete('tab')
    else params.set('tab', tab)
    const qs = params.toString()
    return qs ? `${pathname}?${qs}` : pathname
  }

  const items = [
    { key: 'overview', label: t('detail.overviewTab') },
    { key: 'manage', label: t('detail.manageTab') },
    ...(showRatings ? [{ key: 'ratings', label: t('detail.ratingsTab') }] : []),
    ...(showReviews ? [{ key: 'reviews', label: t('detail.reviewsTab') }] : []),
    ...(showManagers ? [{ key: 'managers', label: t('detail.managersTab') }] : []),
  ].map((item) => ({
    href: hrefFor(item.key),
    label: item.label,
    active: item.key === active,
  }))

  return <Tabs line label={t('detail.tabsLabel')} items={items} />
}
