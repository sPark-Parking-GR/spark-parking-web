'use client'

import { useActionState, useEffect, useRef, useState } from 'react'
import type { RefObject } from 'react'
import { CircleAlert, LockKeyhole, Mail, TriangleAlert, UserRound } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { FloatingInput } from '@/components/FloatingInput'
import { Card, CardHead } from '@/components/portal/Card'
import { SaveFooter } from '@/components/portal/SaveFooter'
import { useUnsavedChangesGuard } from '@/components/portal/useUnsavedChangesGuard'
import { updateProfileAction } from '@/lib/profile-actions'
import type { ProfileActionResult } from '@/lib/profile-actions'
import { DETAILS_ID } from './IdentityCard'

// Mirrors profileSchema in profile-actions.ts. Counted after trim, as the server counts it.
export const NAME_MAX = 120
const SAVED_FLASH_MS = 1600
const INITIAL_STATE: ProfileActionResult = { ok: true }

interface DetailsCardProps {
  email: string
  savedName: string
  draft: string
  onDraftChange: (value: string) => void
  onSaved: (name: string) => void
  nameRef: RefObject<HTMLInputElement | null>
}

export function DetailsCard({
  email,
  savedName,
  draft,
  onDraftChange,
  onSaved,
  nameRef,
}: DetailsCardProps) {
  const t = useTranslations('profile')
  const formRef = useRef<HTMLFormElement>(null)
  const submitted = useRef('')
  const [state, formAction, pending] = useActionState(updateProfileAction, INITIAL_STATE)
  const [flash, setFlash] = useState(false)
  // The error note belongs to the attempt that produced it; typing again retires it.
  const [dismissed, setDismissed] = useState<ProfileActionResult | null>(null)

  const trimmed = draft.trim()
  const dirty = trimmed !== savedName.trim()
  const tooLong = trimmed.length > NAME_MAX
  const canSave = dirty && !tooLong && !pending
  const guard = useUnsavedChangesGuard(dirty && !pending)
  const saveError = state !== INITIAL_STATE && !state.ok && dismissed !== state ? state : null

  useEffect(() => {
    if (state === INITIAL_STATE || !state.ok) return
    onSaved(submitted.current)
    setFlash(true)
    const timer = setTimeout(() => setFlash(false), SAVED_FLASH_MS)
    return () => clearTimeout(timer)
  }, [state, onSaved])

  const describedBy = tooLong ? 'profile-name-error profile-name-help' : 'profile-name-help'

  return (
    <Card index={1} id={DETAILS_ID} labelledBy="profile-details-title" className="pt-sec">
      <CardHead
        icon={<UserRound size={20} strokeWidth={1.8} />}
        tone="blue"
        title={t('heading')}
        titleId="profile-details-title"
        sub={t('detailsSubtitle')}
      />

      {guard}
      <form
        ref={formRef}
        action={formAction}
        noValidate
        onSubmit={(event) => {
          if (!canSave) {
            event.preventDefault()
            return
          }
          submitted.current = trimmed
        }}
      >
        <div className="pt-cbody">
          <div className="pt-grid2">
            <div className="pt-fwrap">
              <FloatingInput
                ref={nameRef}
                id="profile-name"
                name="displayName"
                label={t('nameLabel')}
                icon={<UserRound size={18} strokeWidth={1.8} />}
                type="text"
                autoComplete="name"
                value={draft}
                readOnly={pending}
                aria-invalid={tooLong ? true : undefined}
                aria-describedby={describedBy}
                onChange={(event) => {
                  onDraftChange(event.target.value)
                  setDismissed(state)
                }}
              />
              {tooLong ? (
                <p className="pt-msg pt-msg--err" id="profile-name-error">
                  <CircleAlert size={16} strokeWidth={1.8} aria-hidden="true" />
                  {t('errors.nameTooLong')}
                  <span className="pt-counter">
                    {trimmed.length}/{NAME_MAX}
                  </span>
                </p>
              ) : null}
              <p className="pt-help" id="profile-name-help">
                {t('nameHint', { email })}
              </p>
            </div>

            <div className="pt-fwrap">
              <FloatingInput
                id="profile-email"
                label={t('emailLabel')}
                icon={<Mail size={18} strokeWidth={1.8} />}
                type="email"
                value={email}
                readOnly
                aria-readonly="true"
                trailing={
                  <span
                    className="pt-trail"
                    tabIndex={0}
                    role="img"
                    aria-label={t('emailLocked')}
                    data-tooltip={t('emailLocked')}
                    data-tooltip-pos="bottom"
                  >
                    <LockKeyhole size={18} strokeWidth={1.8} aria-hidden="true" />
                  </span>
                }
              />
            </div>
          </div>

          {saveError && !saveError.ok ? (
            <div className="pt-note pt-t-bad" role="alert">
              <TriangleAlert size={18} strokeWidth={1.8} aria-hidden="true" />
              <span>
                {saveError.detail ?? t('saveFailed')}
                <button type="button" onClick={() => formRef.current?.requestSubmit()}>
                  {t('retry')}
                </button>
              </span>
            </div>
          ) : null}
        </div>

        <SaveFooter
          dirty={dirty}
          pending={pending}
          justSaved={flash}
          disabled={tooLong}
          saveLabel={t('save')}
          onDiscard={() => {
            onDraftChange(savedName)
            setDismissed(state)
          }}
        />
      </form>
    </Card>
  )
}
