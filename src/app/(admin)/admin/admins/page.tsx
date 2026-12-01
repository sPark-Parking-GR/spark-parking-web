import { redirect } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { PageHeader } from '@/components/PageHeader'
import { Notice } from '@/components/portal/Notice'
import { AdminInviteForm } from '@/components/AdminInviteForm'
import { AdminInviteTable } from '@/components/AdminInviteTable'
import { hasPlatformPermission } from '@spark/types'
import { requireSession } from '@/lib/dal'
import { listAdminInvitesAction } from '@/lib/admin-invite-actions'

export default async function AdminAdminsPage() {
  const session = await requireSession()
  if (!hasPlatformPermission(session.user.role, 'identity:admin.invite')) {
    redirect('/dashboard')
  }

  const t = await getTranslations('adminInvites')
  const invites = await listAdminInvitesAction()

  return (
    <div className="pt-page">
      <PageHeader title={t('title')} description={t('description')} />
      <Notice tone="info">{t('explainer')}</Notice>
      <AdminInviteForm />
      <AdminInviteTable items={invites} />
    </div>
  )
}
