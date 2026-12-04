'use client'

import { useState, useTransition } from 'react'
import type { ReactNode } from 'react'
import { isRedirectError } from 'next/dist/client/components/redirect-error'
import { getURLFromRedirectError } from 'next/dist/client/components/redirect'
import { Notice } from './Notice'
import { useToast } from './Toast'

const LOGIN_PATH = '/login'

/**
 * What a confirmed action came to: done, done with a caveat the person must read before the
 * dialog goes away (e.g. resent but not delivered), or refused.
 */
export type ConfirmOutcome = { ok: true; warning?: ReactNode } | { ok: false; error: ReactNode }

interface Options {
  run: () => Promise<ConfirmOutcome>
  /** Toast shown once the dialog has closed after a clean success. */
  successMessage: string
  /** Runs after a clean success, e.g. `router.refresh()`. */
  onSuccess?: () => void
  /** The server action ends in `redirect()` on success, so a redirect (other than to login) is the success signal. */
  redirectsOnSuccess?: boolean
}

/**
 * The shared feedback contract of a confirm dialog. Success closes it and toasts, a warning
 * keeps it open under a warn notice, a refusal keeps it open under an error notice, and none of
 * it can be dismissed while pending. Spread `dialogProps` onto `ConfirmDialog`.
 */
export function useConfirmAction({ run, successMessage, onSuccess, redirectsOnSuccess }: Options) {
  const { show } = useToast()
  const [open, setOpen] = useState(false)
  const [outcome, setOutcome] = useState<ConfirmOutcome | null>(null)
  const [pending, startTransition] = useTransition()

  const openDialog = () => {
    setOutcome(null)
    setOpen(true)
  }

  const confirm = () => {
    setOutcome(null)
    startTransition(async () => {
      let result: ConfirmOutcome
      try {
        result = await run()
      } catch (error) {
        if (
          redirectsOnSuccess &&
          isRedirectError(error) &&
          getURLFromRedirectError(error) !== LOGIN_PATH
        ) {
          show(successMessage)
        }
        throw error
      }
      if (!result.ok || result.warning) {
        setOutcome(result)
        return
      }
      setOpen(false)
      show(successMessage)
      onSuccess?.()
    })
  }

  const notice = outcome ? (
    <Notice tone={outcome.ok ? 'warn' : 'bad'} role="alert">
      {outcome.ok ? outcome.warning : outcome.error}
    </Notice>
  ) : null

  return {
    openDialog,
    dialogProps: { open, onClose: () => setOpen(false), onConfirm: confirm, pending, notice },
  }
}
