import { getTranslations } from 'next-intl/server'
import { PageLoading } from '@/components/portal/PageLoading'
import { Skeleton } from '@/components/Skeleton'
import { TariffEditorSkeleton } from '@/components/TariffEditorSkeleton'

export default async function Loading() {
  const t = await getTranslations('tariffs')

  return (
    <PageLoading
      title=""
      titleAccessory={<Skeleton width={220} height={28} radius={8} />}
      crumbs={[
        { label: t('list.title'), href: '/dashboard/tariffs' },
        { label: <Skeleton width={110} height={14} /> },
      ]}
    >
      <TariffEditorSkeleton />
    </PageLoading>
  )
}
