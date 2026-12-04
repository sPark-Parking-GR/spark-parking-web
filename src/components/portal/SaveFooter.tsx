'use client'

import { Check } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { Spinner } from '@/components/Spinner'

interface Props {
  dirty: boolean
  pending: boolean
  /** Briefly true after a successful save: the button turns green and reads "Saved". */
  justSaved?: boolean
  /** Extra reasons saving is not possible yet (validation). */
  disabled?: boolean
  onDiscard?: () => void
  saveLabel?: string
}

/**
 * Card foot for an editor form: status on the left, Discard + Save on the right. Floats
 * above the tab bar on phones while there are unsaved changes. Render it inside the <form>;
 * Save is the submit button.
 */
export function SaveFooter({ dirty, pending, justSaved, disabled, onDiscard, saveLabel }: Props) {
  const t = useTranslations('portal.save')
  const flash = Boolean(justSaved) && !dirty

  return (
    <div className={`pt-cfoot${dirty ? ' pt-cfoot--dirty' : ''}`}>
      <span className="pt-cstat" role="status">
        {dirty ? (
          <>
            <i className="pt-cstat__dot" aria-hidden="true" />
            <span>{t('unsaved')}</span>
          </>
        ) : (
          <>
            <Check size={16} strokeWidth={2} aria-hidden="true" />
            <span>{t('allSaved')}</span>
          </>
        )}
      </span>
      <div className="pt-btns">
        {dirty && onDiscard ? (
          <button
            type="button"
            className="pt-btn pt-btn--lg"
            disabled={pending}
            onClick={onDiscard}
          >
            {t('discard')}
          </button>
        ) : null}
        <button
          type="submit"
          className={`pt-btn pt-btn--pri pt-btn--lg${flash ? ' pt-btn--ok' : ''}`}
          disabled={!dirty || pending || disabled}
          aria-busy={pending}
        >
          {pending ? <Spinner size={16} /> : <Check size={16} strokeWidth={2} aria-hidden="true" />}
          {pending ? t('saving') : flash ? t('saved') : (saveLabel ?? t('save'))}
        </button>
      </div>
    </div>
  )
}
