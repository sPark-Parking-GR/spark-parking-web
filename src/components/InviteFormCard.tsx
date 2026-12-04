'use client'

import { useId } from 'react'
import type { ReactNode, RefObject } from 'react'
import { useFormStatus } from 'react-dom'
import { MailPlus } from 'lucide-react'
import { Card, CardHead } from './portal/Card'
import { Spinner } from './Spinner'

interface Props {
  title: string
  formRef: RefObject<HTMLFormElement | null>
  action: (formData: FormData) => void
  onSubmit: () => void
  /** Result banners (`Notice`) shown above the fields. */
  notices?: ReactNode
  submitLabel: string
  pendingLabel: string
  submitDisabled?: boolean
  submitTooltip?: string
  /** `Field`s; laid out two to a row. */
  children: ReactNode
}

function SubmitButton({
  label,
  pendingLabel,
  disabled,
  tooltip,
}: {
  label: string
  pendingLabel: string
  disabled?: boolean
  tooltip?: string
}) {
  const { pending } = useFormStatus()
  return (
    <button
      type="submit"
      className="pt-btn pt-btn--pri"
      disabled={pending || disabled}
      aria-busy={pending ? true : undefined}
      aria-disabled={disabled ? true : undefined}
      data-tooltip={tooltip}
      data-tooltip-pos="bottom"
    >
      {pending ? (
        <>
          <Spinner size={16} />
          {pendingLabel}
        </>
      ) : (
        label
      )}
    </button>
  )
}

/** The invite form card shared by operator onboarding, platform admin and team invites. */
export function InviteFormCard({
  title,
  formRef,
  action,
  onSubmit,
  notices,
  submitLabel,
  pendingLabel,
  submitDisabled,
  submitTooltip,
  children,
}: Props) {
  const titleId = useId()
  return (
    <form ref={formRef} action={action} onSubmit={onSubmit} noValidate>
      <Card index={1} labelledBy={titleId}>
        <CardHead
          titleId={titleId}
          icon={<MailPlus size={20} strokeWidth={1.8} />}
          tone="blue"
          title={title}
        />
        <div className="pt-cbody pt-form">
          {notices}
          <div className="pt-grid2">{children}</div>
          <div className="pt-btns">
            <SubmitButton
              label={submitLabel}
              pendingLabel={pendingLabel}
              disabled={submitDisabled}
              tooltip={submitTooltip}
            />
          </div>
        </div>
      </Card>
    </form>
  )
}
