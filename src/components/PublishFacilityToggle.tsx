'use client'

import { useOptimistic, useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { useToast } from './portal/Toast'
import { updateFacilityLiveAction } from '@/lib/facility-actions'

interface Props {
  id: string
  initialIsActive: boolean
  initialIsPublished: boolean
  /** Why going live is not possible yet (operator not verified); switching off stays allowed. */
  lockedHint?: string
}

export function PublishFacilityToggle({
  id,
  initialIsActive,
  initialIsPublished,
  lockedHint,
}: Props) {
  const t = useTranslations('facilities')
  const router = useRouter()
  const [isLive, setIsLive] = useState(initialIsActive && initialIsPublished)
  const [optimisticLive, setOptimisticLive] = useOptimistic(isLive)
  const [, startTransition] = useTransition()
  const { show } = useToast()
  // Guards against out-of-order responses: interaction stays enabled while a
  // toggle is in flight, so a later click can fire before an earlier one
  // resolves. Only the response matching the most recent click is allowed to
  // commit, so a stale one can't clobber isLive with an outdated value.
  const latestRequestId = useRef(0)

  const locked = lockedHint !== undefined && !optimisticLive
  const label = locked
    ? lockedHint
    : optimisticLive
      ? t('publishToggle.live')
      : t('publishToggle.notLive')

  const toggle = () => {
    const next = !optimisticLive
    const requestId = ++latestRequestId.current
    startTransition(async () => {
      setOptimisticLive(next)
      const res = await updateFacilityLiveAction(id, next)
      if (requestId !== latestRequestId.current) return
      if (!res.ok) {
        // Transition ends without committing next, so optimisticLive
        // falls back to isLive (the pre-toggle value) automatically.
        show(res.detail ?? t(res.errorKey), 'bad')
        return
      }
      setIsLive(next)
      router.refresh()
    })
  }

  return (
    <label className="pt-check" data-tooltip={label} data-tooltip-pos="bottom">
      <input
        type="checkbox"
        role="switch"
        className="pt-switch"
        checked={optimisticLive}
        aria-label={label}
        disabled={locked}
        onChange={toggle}
      />
      <span aria-hidden="true">
        {optimisticLive ? t('publishToggle.liveShort') : t('publishToggle.notLiveShort')}
      </span>
    </label>
  )
}
