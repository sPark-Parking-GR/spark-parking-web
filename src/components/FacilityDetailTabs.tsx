'use client'

import { usePathname, useSearchParams } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { Tabs } from '@/components/portal/Tabs'

interface Props {
  active: string
  showManagers?: boolean
}

export function FacilityDetailTabs({ active, showManagers }: Props) {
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
    ...(showManagers ? [{ key: 'managers', label: t('detail.managersTab') }] : []),
  ].map((item) => ({
    href: hrefFor(item.key),
    label: item.label,
    active: item.key === active,
  }))

  return <Tabs line label={t('detail.tabsLabel')} items={items} />
}
