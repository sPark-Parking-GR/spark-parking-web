'use client'

import type { ReactNode } from 'react'

interface Props {
  /** The `id` of the field to focus, which lives elsewhere on the page. */
  targetId: string
  children: ReactNode
}

/** Empty-state action for a list whose create form is on the same page: jump to its first field. */
export function FocusTargetButton({ targetId, children }: Props) {
  return (
    <button
      type="button"
      className="pt-btn pt-btn--pri pt-btn--sm"
      onClick={() => document.getElementById(targetId)?.focus()}
    >
      {children}
    </button>
  )
}
