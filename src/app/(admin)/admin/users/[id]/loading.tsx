import { getTranslations } from 'next-intl/server'
import { DetailSkeleton } from '@/components/portal/DetailSkeleton'
import { PageLoading } from '@/components/portal/PageLoading'

export default async function Loading() {
  const t = await getTranslations('adminUsers.detail')

  return (
    <PageLoading
      title={t('title')}
      crumbs={[{ label: t('crumb'), href: '/admin/users' }, { label: t('title') }]}
    >
      <DetailSkeleton sections={4} facts={2} />
    </PageLoading>
  )
}
