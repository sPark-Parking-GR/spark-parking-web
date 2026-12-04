'use client'

import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { useOptimistic, useTransition } from 'react'
import { List, Map as MapIcon } from 'lucide-react'
import { Segmented } from './portal/Segmented'

type View = 'table' | 'map'

export function ViewToggle() {
  const t = useTranslations('portal.view')
  const pathname = usePathname()
  const router = useRouter()
  const searchParams = useSearchParams()
  const [, startTransition] = useTransition()
  const current: View = searchParams.get('view') === 'map' ? 'map' : 'table'
  const [active, setActive] = useOptimistic(current)

  const select = (view: View) => {
    const params = new URLSearchParams(searchParams)
    if (view === 'map') params.set('view', 'map')
    else params.delete('view')
    const qs = params.toString()
    startTransition(() => {
      setActive(view)
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
    })
  }

  return (
    <Segmented
      label={t('label')}
      value={active}
      onChange={select}
      iconsOnNarrow
      options={[
        {
          value: 'table',
          label: t('table'),
          icon: <List size={16} strokeWidth={1.8} aria-hidden="true" />,
        },
        {
          value: 'map',
          label: t('map'),
          icon: <MapIcon size={16} strokeWidth={1.8} aria-hidden="true" />,
        },
      ]}
    />
  )
}
