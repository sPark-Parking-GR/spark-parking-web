import { getTranslations } from 'next-intl/server'
import { getDashboardFormatters } from '@/lib/get-dashboard-formatters'
import { Mail } from 'lucide-react'
import { ResendInviteButton } from './ResendInviteButton'
import { RevokeInviteButton } from './RevokeInviteButton'
import { INVITE_DATE_FORMAT, InviteStatusPill } from './InviteStatusPill'
import { DataTable } from './portal/DataTable'
import { bulkResendInvitesAction, bulkRevokeInvitesAction } from '@/lib/bulk-actions'
import { FocusTargetButton } from './portal/FocusTargetButton'
import { OPERATOR_INVITE_EMAIL_ID } from '@/lib/invite-field-ids'
import type { InviteStatus, InviteSummary } from '@/lib/invite-actions'

interface Props {
  items: InviteSummary[]
}

const STATUS_LABEL: Record<InviteStatus, string> = {
  PENDING: 'status.pending',
  ACCEPTED: 'status.accepted',
  EXPIRED: 'status.expired',
  REVOKED: 'status.revoked',
}

export async function InviteTable({ items }: Props) {
  const t = await getTranslations('onboarding')
  const format = await getDashboardFormatters()
  const date = (value: string) => format.dateTime(new Date(value), INVITE_DATE_FORMAT)

  return (
    <DataTable
      id="operator-invites"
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
          <FocusTargetButton targetId={OPERATOR_INVITE_EMAIL_ID}>
            {t('empty.action')}
          </FocusTargetButton>
        ),
      }}
      sort={{ default: { key: 'created', dir: 'desc' } }}
      bulk={{
        storageKey: 'operator-invites:selection',
        name: (item) => item.email,
        selectable: (item) => item.status === 'PENDING',
        actions: [
          {
            id: 'resend',
            label: t('resend.trigger'),
            run: bulkResendInvitesAction,
            success: 'onboarding.bulk.resendDone',
            confirm: { title: t('bulk.resendTitle'), text: 'onboarding.bulk.resendText' },
          },
          {
            id: 'revoke',
            label: t('revoke.trigger'),
            tone: 'danger',
            run: bulkRevokeInvitesAction,
            success: 'onboarding.bulk.revokeDone',
            confirm: { title: t('bulk.revokeTitle'), text: 'onboarding.bulk.revokeText' },
          },
        ],
      }}
      columns={[
        {
          id: 'business',
          header: t('table.businessName'),
          kind: 'primary',
          cell: (item) => item.businessName || '—',
          sort: { value: (item) => item.businessName || null },
        },
        {
          id: 'email',
          header: t('table.email'),
          className: 'pt-muted',
          cell: (item) => item.email,
          sort: { value: (item) => item.email },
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
                <ResendInviteButton id={item.id} />
                <RevokeInviteButton id={item.id} />
              </>
            ) : (
              <span className="pt-dim">—</span>
            ),
        },
      ]}
    />
  )
}
