'use client'

import { useActionState, useEffect, useState } from 'react'
import { useFormStatus } from 'react-dom'
import { useTranslations } from 'next-intl'
import { Modal } from './Modal'
import { Spinner } from './Spinner'
import { Notice } from './portal/Notice'
import { cancelBookingAction } from '@/lib/booking-actions'
import type { BookingActionResult } from '@/lib/booking-actions'

interface Props {
  id: string
}

const INITIAL: BookingActionResult | null = null

function ConfirmButton() {
  const t = useTranslations('bookings')
  const { pending } = useFormStatus()
  return (
    <button
      type="submit"
      className="pt-btn pt-btn--danger"
      disabled={pending}
      aria-busy={pending ? true : undefined}
    >
      {pending ? (
        <>
          <Spinner size={15} />
          {t('detail.cancel.cancelling')}
        </>
      ) : (
        t('detail.cancel.confirm')
      )}
    </button>
  )
}

export function CancelBookingButton({ id }: Props) {
  const t = useTranslations('bookings')
  const [open, setOpen] = useState(false)
  const [state, formAction] = useActionState(
    async (_prev: BookingActionResult | null, formData: FormData) => cancelBookingAction(formData),
    INITIAL,
  )

  useEffect(() => {
    if (state?.ok) setOpen(false)
  }, [state])

  return (
    <>
      <button type="button" className="pt-btn pt-btn--danger-soft" onClick={() => setOpen(true)}>
        {t('detail.cancel.button')}
      </button>

      <Modal open={open} onClose={() => setOpen(false)} title={t('detail.cancel.modalTitle')}>
        <p className="pt-modal__text">{t('detail.cancel.modalText')}</p>
        {state && !state.ok ? (
          <Notice tone="bad" role="alert">
            {t(`errors.${state.errorKey}`)}
          </Notice>
        ) : null}
        <form action={formAction} className="pt-modal__foot">
          <input type="hidden" name="id" value={id} />
          <button type="button" className="pt-btn" onClick={() => setOpen(false)}>
            {t('actions.cancel')}
          </button>
          <ConfirmButton />
        </form>
      </Modal>
    </>
  )
}
