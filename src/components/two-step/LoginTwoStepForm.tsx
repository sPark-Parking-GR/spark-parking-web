'use client'

import { useEffect, useId, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { useTranslations } from 'next-intl'
import { Check, KeyRound, ShieldCheck } from 'lucide-react'
import { MFA_CODE_DIGITS } from '@spark/types'
import { AuthBanner } from '@/components/AuthBanner'
import { FloatingInput } from '@/components/FloatingInput'
import { Spinner } from '@/components/Spinner'
import { supportTags } from '@/components/support-tags'
import { verifyTwoStepAction, type TwoStepErrorKey } from '@/lib/mfa-sign-in-actions'

interface Props {
  email: string
  /** The factor checked out and the session is set; `redirectTo` is where sign-in was headed. */
  onVerified: (redirectTo: string) => void
  /** The pending sign-in is gone: back to the password, with `reason` to say why. */
  onRestart: (reason: 'expired' | 'changeAccount') => void
}

type Mode = 'code' | 'recovery'

const SUCCESS_HOLD_MS = 450

function formatCountdown(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = String(totalSeconds % 60).padStart(2, '0')
  return `${minutes}:${seconds}`
}

/**
 * The second step of sign-in, on the same card: a code from the authenticator, or one recovery
 * code. The challenge itself never reaches the browser; the server action reads it from its
 * httpOnly cookie.
 */
export function LoginTwoStepForm({ email, onVerified, onRestart }: Props) {
  const t = useTranslations('login')
  const tTwoStep = useTranslations('twoStep')
  const uid = useId()
  const alertId = `${uid}-alert`
  const inputRef = useRef<HTMLInputElement>(null)
  const mounted = useRef(true)
  const [mode, setMode] = useState<Mode>('code')
  const [value, setValue] = useState('')
  const [error, setError] = useState<TwoStepErrorKey | null>(null)
  const [pending, setPending] = useState(false)
  const [succeeded, setSucceeded] = useState(false)
  const [cooldownEnd, setCooldownEnd] = useState<number | null>(null)
  const [cooldown, setCooldown] = useState(0)

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  useEffect(() => {
    if (cooldownEnd === null) {
      setCooldown(0)
      return undefined
    }
    const tick = () => {
      const remaining = Math.max(0, Math.ceil((cooldownEnd - Date.now()) / 1000))
      setCooldown(remaining)
      if (remaining === 0) setCooldownEnd(null)
    }
    tick()
    const id = setInterval(tick, 250)
    return () => clearInterval(id)
  }, [cooldownEnd])

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (pending || succeeded || cooldown > 0) return
    const typed = value.trim()
    if (typed.length === 0) {
      setError('codeInvalid')
      inputRef.current?.focus()
      return
    }
    setPending(true)
    setError(null)
    const result = await verifyTwoStepAction(
      mode === 'code' ? { code: typed } : { recoveryCode: typed },
    )
    if (!mounted.current) return
    setPending(false)

    if (result.ok) {
      setSucceeded(true)
      await new Promise((resolve) => setTimeout(resolve, SUCCESS_HOLD_MS))
      if (mounted.current) onVerified(result.redirectTo)
      return
    }
    if (result.errorKey === 'challengeExpired') {
      onRestart('expired')
      return
    }
    if (result.errorKey === 'tooManyAttempts' && result.retryAfter) {
      setCooldownEnd(Date.now() + result.retryAfter * 1000)
    }
    setValue('')
    setError(result.errorKey)
    inputRef.current?.focus()
  }

  const switchMode = () => {
    setMode((current) => (current === 'code' ? 'recovery' : 'code'))
    setValue('')
    setError(null)
    inputRef.current?.focus()
  }

  return (
    <form className="pt-auth__form" onSubmit={submit} noValidate>
      <div className="pt-auth__step pt-auth__step--forward">
        <div className="pt-auth__who">
          <span className="pt-auth__avatar" aria-hidden="true">
            {email.charAt(0).toUpperCase()}
          </span>
          <span className="pt-auth__email">{email}</span>
          <button
            type="button"
            className="pt-auth__who-change"
            onClick={() => onRestart('changeAccount')}
            disabled={pending || succeeded}
          >
            {t('change')}
          </button>
        </div>

        <p className="pt-auth__context">
          <strong>{t('twoStep.heading')}</strong>{' '}
          {mode === 'code' ? t('twoStep.codeHint') : t('twoStep.recoveryHint')}
        </p>

        {error ? (
          <AuthBanner id={alertId} tone={error === 'tooManyAttempts' ? 'warn' : 'error'}>
            <span>
              <strong>{tTwoStep(`errors.${error}`)}</strong>{' '}
              {t.rich(`twoStep.${error}Hint`, supportTags())}
            </span>
          </AuthBanner>
        ) : null}

        <div className="pt-fwrap">
          <FloatingInput
            ref={inputRef}
            key={mode}
            id={`${uid}-${mode}`}
            label={mode === 'code' ? t('twoStep.codeLabel') : t('twoStep.recoveryLabel')}
            icon={
              mode === 'code' ? (
                <ShieldCheck size={18} strokeWidth={2} />
              ) : (
                <KeyRound size={18} strokeWidth={2} />
              )
            }
            name={mode === 'code' ? 'code' : 'recoveryCode'}
            inputMode={mode === 'code' ? 'numeric' : 'text'}
            autoComplete={mode === 'code' ? 'one-time-code' : 'off'}
            autoCapitalize="characters"
            spellCheck={false}
            maxLength={mode === 'code' ? MFA_CODE_DIGITS : 32}
            autoFocus
            value={value}
            onChange={(event) =>
              setValue(mode === 'code' ? event.target.value.replace(/\D/g, '') : event.target.value)
            }
            disabled={pending || succeeded}
            aria-invalid={error === 'codeInvalid' ? true : undefined}
            aria-describedby={error ? alertId : undefined}
          />
        </div>

        <button
          type="submit"
          className={`pt-btn pt-btn--pri pt-btn--lg pt-btn--block${succeeded ? ' pt-btn--ok' : ''}`}
          disabled={pending || succeeded || cooldown > 0}
          aria-busy={pending && !succeeded}
        >
          {succeeded ? (
            <Check size={20} strokeWidth={2.6} aria-hidden="true" />
          ) : pending ? (
            <Spinner size={16} />
          ) : null}
          {succeeded
            ? t('signedIn')
            : cooldown > 0
              ? t('tryAgainIn', { time: formatCountdown(cooldown) })
              : pending
                ? t('twoStep.verifying')
                : t('twoStep.verify')}
        </button>

        <p className="pt-auth__links">
          <button type="button" className="pt-tlink" onClick={switchMode} disabled={pending}>
            {mode === 'code' ? t('twoStep.useRecovery') : t('twoStep.useCode')}
          </button>
        </p>
      </div>
    </form>
  )
}
