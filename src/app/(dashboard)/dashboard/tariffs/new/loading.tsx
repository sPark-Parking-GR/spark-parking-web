import { getTranslations } from 'next-intl/server'
import { PageLoading } from '@/components/portal/PageLoading'
import { TariffEditorSkeleton } from '@/components/TariffEditorSkeleton'

export default async function Loading() {
  const t = await getTranslations('tariffs')

  return (
    <PageLoading
      title={t('new.pageTitle')}
      crumbs={[
        { label: t('list.title'), href: '/dashboard/tariffs' },
        { label: t('new.pageTitle') },
      ]}
    >
      <TariffEditorSkeleton />
    </PageLoading>
  )
}
