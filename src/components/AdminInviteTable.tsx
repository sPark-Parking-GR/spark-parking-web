import { getTranslations } from 'next-intl/server'
import { getDashboardFormatters } from '@/lib/get-dashboard-formatters'
import { Mail } from 'lucide-react'
import { ResendAdminInviteButton } from './ResendAdminInviteButton'
import { RevokeAdminInviteButton } from './RevokeAdminInviteButton'
import { INVITE_DATE_FORMAT, InviteStatusPill } from './InviteStatusPill'
import { DataTable } from './portal/DataTable'
import { bulkResendAdminInvitesAction, bulkRevokeAdminInvitesAction } from '@/lib/bulk-actions'
import { FocusTargetButton } from './portal/FocusTargetButton'
import { ADMIN_INVITE_EMAIL_ID } from '@/lib/invite-field-ids'
import type { AdminInviteStatus, AdminInviteSummary } from '@/lib/admin-invite-types'

interface Props {
  items: AdminInviteSummary[]
}

const STATUS_LABEL: Record<AdminInviteStatus, string> = {
  PENDING: 'status.pending',
  ACCEPTED: 'status.accepted',
  EXPIRED: 'status.expired',
  REVOKED: 'status.revoked',
}

export async function AdminInviteTable({ items }: Props) {
  const t = await getTranslations('adminInvites')
  const format = await getDashboardFormatters()
  const date = (value: string) => format.dateTime(new Date(value), INVITE_DATE_FORMAT)

  return (
    <DataTable
      id="admin-invites"
      title={t('list.title')}
      icon={<Mail size={20} strokeWidth={1.8} />}
      tone="violet"
      rows={items}
      rowKey={(item) => item.id}
      empty={{
        icon: <Mail size={26} strokeWidth={1.8} />,
        title: t('empty.title'),
        message: t('empty.message'),
        action: (
          <FocusTargetButton targetId={ADMIN_INVITE_EMAIL_ID}>
            {t('empty.action')}
          </FocusTargetButton>
        ),
      }}
      sort={{ default: { key: 'created', dir: 'desc' } }}
      bulk={{
        storageKey: 'admin-invites:selection',
        name: (item) => item.email,
        selectable: (item) => item.status === 'PENDING',
        actions: [
          {
            id: 'resend',
            label: t('resend.trigger'),
            run: bulkResendAdminInvitesAction,
            success: 'adminInvites.bulk.resendDone',
            confirm: { title: t('bulk.resendTitle'), text: 'adminInvites.bulk.resendText' },
          },
          {
            id: 'revoke',
            label: t('revoke.trigger'),
            tone: 'danger',
            run: bulkRevokeAdminInvitesAction,
            success: 'adminInvites.bulk.revokeDone',
            confirm: { title: t('bulk.revokeTitle'), text: 'adminInvites.bulk.revokeText' },
          },
        ],
      }}
      columns={[
        {
          id: 'email',
          header: t('table.email'),
          kind: 'primary',
          cell: (item) => item.email,
          sort: { value: (item) => item.email },
        },
        {
          id: 'name',
          header: t('table.displayName'),
          className: 'pt-muted',
          cell: (item) => item.displayName ?? t('table.noDisplayName'),
          sort: { value: (item) => item.displayName },
        },
        {
          id: 'status',
          header: t('table.status'),
          cell: (item) => (
            <InviteStatusPill status={item.status} label={t(STATUS_LABEL[item.status])} />
          ),
          sort: { value: (item) => item.status },
        },
        {
          id: 'expires',
          header: t('table.expiresAt'),
          kind: 'date',
          className: 'pt-muted',
          cell: (item) => date(item.expiresAt),
          sort: { value: (item) => new Date(item.expiresAt).getTime(), firstDir: 'desc' },
        },
        {
          id: 'created',
          header: t('table.createdAt'),
          kind: 'date',
          className: 'pt-muted',
          cell: (item) => date(item.createdAt),
          sort: { value: (item) => new Date(item.createdAt).getTime(), firstDir: 'desc' },
        },
        {
          id: 'actions',
          header: t('table.actions'),
          kind: 'actions',
          cell: (item) =>
            item.status === 'PENDING' ? (
              <>
                <ResendAdminInviteButton id={item.id} />
                <RevokeAdminInviteButton id={item.id} />
              </>
            ) : (
              <span className="pt-dim">—</span>
            ),
        },
      ]}
    />
  )
}
