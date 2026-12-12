import { getTranslations } from 'next-intl/server'
import { getDashboardFormatters } from '@/lib/get-dashboard-formatters'
import { Mail } from 'lucide-react'
import { INVITE_DATE_FORMAT, InviteStatusPill } from './InviteStatusPill'
import { DataTable } from './portal/DataTable'
import { FocusTargetButton } from './portal/FocusTargetButton'
import { TEAM_INVITE_EMAIL_ID } from '@/lib/invite-field-ids'
import type { TeamInviteStatus, TeamMemberInvite } from '@/lib/team-types'

interface Props {
  items: TeamMemberInvite[]
  /** Whether the invite form above can send one: it is locked when the plan has no seat left. */
  canInvite: boolean
}

const STATUS_LABEL: Record<TeamInviteStatus, string> = {
  PENDING: 'invites.status.pending',
  ACCEPTED: 'invites.status.accepted',
  EXPIRED: 'invites.status.expired',
  REVOKED: 'invites.status.revoked',
}

export async function TeamInvitesTable({ items, canInvite }: Props) {
  const t = await getTranslations('team')
  const tRole = await getTranslations('team.roleOptions')
  const format = await getDashboardFormatters()
  const date = (value: string) => format.dateTime(new Date(value), INVITE_DATE_FORMAT)

  return (
    <DataTable
      id="team-invites"
      title={t('invites.title')}
      icon={<Mail size={20} strokeWidth={1.8} />}
      tone="violet"
      rows={items}
      rowKey={(item) => item.id}
      empty={{
        icon: <Mail size={26} strokeWidth={1.8} />,
        title: t('invites.empty'),
        action: canInvite ? (
          <FocusTargetButton targetId={TEAM_INVITE_EMAIL_ID}>
            {t('invites.emptyAction')}
          </FocusTargetButton>
        ) : undefined,
      }}
      sort={{
        default: { key: 'created', dir: 'desc' },
        params: { sort: 'inviteSort', dir: 'inviteDir' },
      }}
      columns={[
        {
          id: 'email',
          header: t('invites.table.email'),
          kind: 'primary',
          cell: (i) => i.email,
          sort: { value: (i) => i.email },
        },
        {
          id: 'role',
          header: t('invites.table.role'),
          className: 'pt-muted',
          cell: (i) => tRole(i.role),
          sort: { value: (i) => tRole(i.role) },
        },
        {
          id: 'status',
          header: t('invites.table.status'),
          cell: (i) => <InviteStatusPill status={i.status} label={t(STATUS_LABEL[i.status])} />,
          sort: { value: (i) => i.status },
        },
        {
          id: 'expires',
          header: t('invites.table.expiresAt'),
          kind: 'date',
          className: 'pt-muted',
          cell: (i) => date(i.expiresAt),
          sort: { value: (i) => new Date(i.expiresAt).getTime(), firstDir: 'desc' },
        },
        {
          id: 'created',
          header: t('invites.table.createdAt'),
          kind: 'date',
          className: 'pt-muted',
          cell: (i) => date(i.createdAt),
          sort: { value: (i) => new Date(i.createdAt).getTime(), firstDir: 'desc' },
        },
      ]}
    />
  )
}
