'use client'

import Link from 'next/link'
import { useActionState, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { ArrowLeft, ArrowRight, Clock } from 'lucide-react'
import { z } from 'zod'
import { PASSWORD_MAX, PASSWORD_MIN } from '@spark/types'
import { AuthBanner } from '@/components/AuthBanner'
import { PasswordField } from '@/components/PasswordField'
import { PasswordLengthMeter } from '@/components/PasswordLengthMeter'
import { PasswordRules } from '@/components/PasswordRules'
import { StepIndicator } from '@/components/StepIndicator'
import { Spinner } from '@/components/Spinner'
import { peekAuthEmail, stashAuthEmail } from '@/lib/auth-handoff'
import { resetPasswordAction } from '@/lib/password-reset-actions'

type ResetPasswordState = {
  error: string | null
  fieldError: string | null
  invalidToken: boolean
}

const INITIAL_STATE: ResetPasswordState = { error: null, fieldError: null, invalidToken: false }

export function ResetPasswordForm({
  token,
  onInvalidToken,
}: {
  token: string
  onInvalidToken?: () => void
}) {
  const t = useTranslations('resetPassword')
  const router = useRouter()
  const passwordRef = useRef<HTMLInputElement>(null)
  // The field is disabled while the action runs and cannot take focus until it settles.
  const refocusPassword = useRef(false)
  const [password, setPassword] = useState('')
  // A field error belongs to the attempt that raised it; typing again retires it.
  const [clearedFor, setClearedFor] = useState<ResetPasswordState | null>(null)
  // The reset link carries no address and the API has no way to look one up from it, so the
  // address is only known when this browser tab requested the link; otherwise the hidden
  // username field is left out rather than sent empty.
  const [email, setEmail] = useState<string | null>(null)

  useEffect(() => {
    setEmail(peekAuthEmail())
  }, [])

  const [state, formAction, isPending] = useActionState(
    async (_prev: ResetPasswordState, formData: FormData): Promise<ResetPasswordState> => {
      const parsed = z
        .string()
        .min(PASSWORD_MIN, t('passwordTooShort'))
        .max(PASSWORD_MAX, t('passwordTooLong'))
        .safeParse(formData.get('password'))

      if (!parsed.success) {
        refocusPassword.current = true
        return {
          error: null,
          fieldError: parsed.error.issues[0]?.message ?? t('genericError'),
          invalidToken: false,
        }
      }

      const result = await resetPasswordAction(token, { password: parsed.data })
      if (!result.ok) {
        if (result.errorKey === 'invalidToken') onInvalidToken?.()
        return {
          error: t(result.errorKey),
          fieldError: null,
          invalidToken: result.errorKey === 'invalidToken',
        }
      }

      if (email) stashAuthEmail(email)
      router.push('/login?reset=success')
      return INITIAL_STATE
    },
    INITIAL_STATE,
  )

  useEffect(() => {
    if (isPending || !refocusPassword.current) return
    refocusPassword.current = false
    passwordRef.current?.focus()
  })

  if (state.invalidToken) {
    return (
      <div className="pt-auth__form pt-auth__status">
        <span className="pt-auth__status-icon pt-auth__status-icon--warn" aria-hidden="true">
          <Clock size={28} strokeWidth={1.75} />
        </span>
        <p className="pt-auth__context" role="status">
          {t('invalidText')}
        </p>
        <Link href="/forgot-password" className="pt-btn pt-btn--pri pt-btn--lg pt-btn--block">
          {t('sendNewLink')}
          <ArrowRight size={16} strokeWidth={2.25} aria-hidden="true" />
        </Link>
        <p className="pt-auth__links">
          <Link href="/login" className="pt-auth__back">
            <ArrowLeft size={16} strokeWidth={2.25} aria-hidden="true" />
            {t('backToLogin')}
          </Link>
        </p>
      </div>
    )
  }

  return (
    <form action={formAction} className="pt-auth__form" noValidate>
      {/* The emailed link is steps one and two done: the password was confirmed and the
          mailbox proved. Only the choice of a new one is left. */}
      <StepIndicator current={3} />

      {email ? (
        <input
          type="text"
          name="email"
          autoComplete="username"
          value={email}
          readOnly
          tabIndex={-1}
          aria-hidden="true"
          className="pt-sr"
        />
      ) : null}

      <PasswordField
        ref={passwordRef}
        id="reset-password"
        name="password"
        label={t('passwordLabel')}
        autoComplete="new-password"
        autoFocus
        disabled={isPending}
        value={password}
        onChange={(value) => {
          setPassword(value)
          setClearedFor(state)
        }}
        error={clearedFor === state ? null : state.fieldError}
      />
      <PasswordLengthMeter password={password} segmented />
      <PasswordRules password={password} />

      {state.error ? <AuthBanner tone="warn">{state.error}</AuthBanner> : null}

      <button
        type="submit"
        className="pt-btn pt-btn--pri pt-btn--lg pt-btn--block"
        disabled={isPending}
        aria-busy={isPending}
      >
        {isPending ? <Spinner size={16} /> : null}
        {isPending ? t('submitting') : t('submit')}
      </button>
    </form>
  )
}
