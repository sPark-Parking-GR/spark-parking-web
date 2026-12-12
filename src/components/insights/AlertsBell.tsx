import { Suspense } from 'react'
import { loadOperatorAlerts } from '@/lib/insights-api'
import { BellLink } from './BellLink'

async function UnreadBell() {
  const alerts = await loadOperatorAlerts({ unreadOnly: true, limit: 1 })
  return <BellLink unreadCount={alerts?.unreadCount ?? 0} />
}

/** Streams in after the header, so a slow alerts call never holds the page back. */
export function AlertsBell() {
  return (
    <Suspense fallback={<BellLink unreadCount={0} />}>
      <UnreadBell />
    </Suspense>
  )
}
