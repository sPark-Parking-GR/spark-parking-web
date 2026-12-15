import { getTranslations } from 'next-intl/server'
import { Mail } from 'lucide-react'
import { ResendInviteButton } from './ResendInviteButton'
import { RevokeInviteButton } from './RevokeInviteButton'
import { INVITE_DATE_FORMAT, InviteStatusPill } from './InviteStatusPill'
import { DataTable } from './portal/DataTable'
import { getDashboardFormatters } from '@/lib/get-dashboard-formatters'
import type { InviteStatus, InviteSummary } from '@/lib/invite-actions'

const STATUS_LABEL: Record<InviteStatus, string> = {
  PENDING: 'status.pending',
  ACCEPTED: 'status.accepted',
  EXPIRED: 'status.expired',
  REVOKED: 'status.revoked',
}

interface Props {
  invites: InviteSummary[]
  /** The API decides per invite; this only hides buttons a viewer could never use. */
  canManage: boolean
}

/** One operator's invitations, onboarding and member alike, with the same actions as /admin/onboarding. */
export async function OperatorInvitesTable({ invites, canManage }: Props) {
  const t = await getTranslations('onboarding')
  const format = await getDashboardFormatters()
  const date = (value: string) => format.dateTime(new Date(value), INVITE_DATE_FORMAT)

  return (
    <DataTable
      id="operator-detail-invites"
      title={t('detail.invites.title')}
      icon={<Mail size={20} strokeWidth={1.8} />}
      tone="violet"
      rows={invites}
      rowKey={(item) => item.id}
      empty={{ icon: <Mail size={26} strokeWidth={1.8} />, title: t('detail.invites.empty') }}
      columns={[
        {
          id: 'email',
          header: t('table.email'),
          kind: 'primary',
          cell: (item) => item.email,
        },
        {
          id: 'status',
          header: t('table.status'),
          cell: (item) => (
            <InviteStatusPill status={item.status} label={t(STATUS_LABEL[item.status])} />
          ),
        },
        {
          id: 'expires',
          header: t('table.expiresAt'),
          kind: 'date',
          className: 'pt-muted',
          cell: (item) => date(item.expiresAt),
        },
        {
          id: 'created',
          header: t('table.createdAt'),
          kind: 'date',
          className: 'pt-muted',
          cell: (item) => date(item.createdAt),
        },
        {
          id: 'actions',
          header: t('table.actions'),
          kind: 'actions',
          cell: (item) =>
            canManage && (item.status === 'PENDING' || item.status === 'EXPIRED') ? (
              <>
                <ResendInviteButton id={item.id} />
                {item.status === 'PENDING' ? <RevokeInviteButton id={item.id} /> : null}
              </>
            ) : (
              <span className="pt-dim">—</span>
            ),
        },
      ]}
    />
  )
}
