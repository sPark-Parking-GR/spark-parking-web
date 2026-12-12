import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { PageHeader } from '@/components/PageHeader'
import type { Crumbs } from './Breadcrumbs'
import { LoadingFlag } from './LoadingFlag'

interface Props {
  /** The real, translated page title: the head is known before the data is. */
  title: string
  description?: string
  crumbs?: Crumbs
  actions?: ReactNode
  /** A skeleton standing in for a title that is only known once the data arrives. */
  titleAccessory?: ReactNode
  /** Skeletons mirroring the loaded layout block for block. */
  children: ReactNode
}

/** Body of a route's loading.tsx: busy page, header progress line, announced once. */
export function PageLoading({
  title,
  description,
  crumbs,
  actions,
  titleAccessory,
  children,
}: Props) {
  const t = useTranslations('portal')

  return (
    <div className="pt-page" aria-busy="true">
      <LoadingFlag />
      <PageHeader
        title={title}
        description={description}
        crumbs={crumbs}
        actions={actions}
        titleAccessory={titleAccessory}
      />
      <span className="pt-sr" role="status">
        {t('loading')}
      </span>
      {children}
    </div>
  )
}
