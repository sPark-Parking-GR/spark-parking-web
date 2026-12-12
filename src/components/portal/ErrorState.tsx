'use client'

import { RefreshCw, TriangleAlert } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { StateBlock } from './StateBlock'

interface Props {
  title?: string
  message?: string
  /** Omit when retrying cannot help (a 403, a missing record). */
  onRetry?: () => void
  pending?: boolean
  variant?: 'inset' | 'card' | 'bare'
  /** 38px retry button, for states inside small cards. */
  snug?: boolean
}

/** Amber dashed panel with an optional primary "Try again"; announced as an alert. */
export function ErrorState({ title, message, onRetry, pending, variant = 'inset', snug }: Props) {
  const t = useTranslations('portal')

  return (
    <StateBlock
      tone="error"
      variant={variant}
      icon={<TriangleAlert size={26} strokeWidth={1.8} />}
      title={title ?? t('sectionError.title')}
      message={message ?? t('sectionError.message')}
    >
      {onRetry ? (
        <button
          type="button"
          className={`pt-btn pt-btn--pri${variant === 'card' ? ' pt-btn--lg' : ''}${snug ? ' pt-btn--snug' : ''}`}
          disabled={pending}
          aria-busy={pending ? true : undefined}
          onClick={onRetry}
        >
          <RefreshCw size={16} strokeWidth={1.8} aria-hidden="true" />
          {t('retry')}
        </button>
      ) : null}
    </StateBlock>
  )
}
