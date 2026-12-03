'use client'

import type { ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { Modal } from '@/components/Modal'

/**
 * The audit entry drawer. The entry is fetched and rendered on the server (the browser never
 * reaches the API), keyed by `?entry=` so it survives a reload and can be linked; closing
 * just navigates back to the same list without that parameter.
 */
export function AuditEntryDialog({
  title,
  closeHref,
  children,
}: {
  title: string
  closeHref: string
  children: ReactNode
}) {
  const router = useRouter()

  return (
    <Modal open wide title={title} onClose={() => router.replace(closeHref, { scroll: false })}>
      {children}
    </Modal>
  )
}
