'use client'

import { Search } from 'lucide-react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { useTransition } from 'react'
import { Spinner } from './Spinner'
import { useDebouncedCallback } from '@/lib/use-debounced-callback'

interface Props {
  param?: string
  placeholder?: string
  resetParams?: string[]
  delay?: number
}

export function SearchInput({
  param = 'q',
  placeholder,
  resetParams = ['skip'],
  delay = 350,
}: Props) {
  const t = useTranslations('portal.search')
  const pathname = usePathname()
  const router = useRouter()
  const searchParams = useSearchParams()
  const [isPending, startTransition] = useTransition()
  const label = placeholder ?? t('placeholder')

  const commit = useDebouncedCallback((term: string) => {
    const params = new URLSearchParams(searchParams)
    if (term) params.set(param, term)
    else params.delete(param)
    for (const r of resetParams) params.delete(r)
    const qs = params.toString()
    startTransition(() => router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }))
  }, delay)

  return (
    <div className="pt-search" role="search">
      <Search size={17} strokeWidth={1.8} aria-hidden="true" />
      <input
        className="pt-search__input"
        type="search"
        defaultValue={searchParams.get(param) ?? ''}
        placeholder={label}
        aria-label={label}
        aria-busy={isPending ? true : undefined}
        onChange={(e) => commit(e.target.value)}
      />
      {isPending ? <Spinner size={15} className="pt-search__spin" /> : null}
    </div>
  )
}
