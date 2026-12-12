import Link from 'next/link'
import { Bell } from 'lucide-react'
import { useTranslations } from 'next-intl'

const MAX_SHOWN = 9

/** The shell header's way into the alerts panel, carrying the unread count. */
export function BellLink({ unreadCount }: { unreadCount: number }) {
  const t = useTranslations('businessInsights.bell')
  const label = unreadCount > 0 ? t('labelUnread', { count: unreadCount }) : t('label')

  return (
    <Link
      href="/dashboard/insights#alerts"
      className="ds-ibtn"
      aria-label={label}
      data-tooltip={label}
      data-tooltip-pos="bottom"
    >
      <Bell size={20} strokeWidth={1.8} aria-hidden="true" />
      {unreadCount > 0 ? (
        <span className="ds-ibtn__badge" aria-hidden="true">
          {unreadCount > MAX_SHOWN ? `${MAX_SHOWN}+` : unreadCount}
        </span>
      ) : null}
    </Link>
  )
}
