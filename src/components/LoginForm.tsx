'use client'

import Link from 'next/link'
import { useActionState, useEffect, useId, useRef, useState } from 'react'
import type { CSSProperties, FormEvent } from 'react'
import { useTranslations } from 'next-intl'
import { ArrowRight, Check, Mail, X } from 'lucide-react'
import { AuthBanner } from '@/components/AuthBanner'
import { FieldError } from '@/components/FieldError'
import { FloatingInput } from '@/components/FloatingInput'
import { PasswordField } from '@/components/PasswordField'
import { Spinner } from '@/components/Spinner'
import { signInAction } from '@/lib/auth-actions'
import type { SignInErrorKey } from '@/lib/auth-actions'
import { stashAuthEmail, takeAuthEmail } from '@/lib/auth-handoff'
import { emailField } from '@/lib/email-schema'
import { forgetRecentLogin, readRecentLogins, rememberRecentLogin } from '@/lib/recent-logins'
import type { RecentLogin } from '@/lib/recent-logins'
import { LoginTwoStepForm } from './two-step/LoginTwoStepForm'

type LoginErrorKind = SignInErrorKey | 'passwordRequired'
type LoginError = { kind: LoginErrorKind; message: string }
type LoginState = { error: LoginError | null }
type Step = 'email' | 'password' | 'code'

const INITIAL_STATE: LoginState = { error: null }

const SLOW_SIGN_IN_MS = 8000
const DEFAULT_RETRY_AFTER_SECONDS = 60
// How long the green "Signed in" state shows before the page exit starts.
const SUCCESS_HOLD_MS = 450

// Errors the person can fix by changing the password they typed: only these mark the field
// invalid. A refused sign-in is deliberately generic, so the password is the one field it can
// be pinned on; an outage or a throttle is nobody's field.
const PASSWORD_FAULT_KINDS: ReadonlySet<LoginErrorKind> = new Set([
  'passwordRequired',
  'invalidCredentials',
  'credentialsInvalid',
])

const stagger = (index: number) => ({ '--i': index }) as CSSProperties

function formatCountdown(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = String(totalSeconds % 60).padStart(2, '0')
  return `${minutes}:${seconds}`
}

export function LoginForm({
  from,
  onLoginSuccess,
  onEmailActivity,
}: {
  from?: string
  onLoginSuccess: (redirectTo: string) => void
  onEmailActivity?: () => void
}) {
  const t = useTranslations('login')
  const uid = useId()
  const emailErrorId = `${uid}-email-error`
  const alertId = `${uid}-alert`

  const formRef = useRef<HTMLFormElement>(null)
  const emailRef = useRef<HTMLInputElement>(null)
  const passwordRef = useRef<HTMLInputElement>(null)
  const mounted = useRef(true)

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  const [step, setStep] = useState<Step>('email')
  const [direction, setDirection] = useState<'forward' | 'back'>('forward')
  // The entrance stagger belongs to the first paint only; replaying it when the person comes
  // back from step 2 would fight the step slide.
  const [staggered, setStaggered] = useState(true)

  // React 19 resets an uncontrolled form once its action resolves, so a wrong password
  // used to wipe the address too and make the retry a full re-type. Both fields are
  // controlled: the email is kept across a failure, the password is cleared explicitly
  // where a failed attempt makes that the expected behaviour.
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  // Off by default: a shared machine should not hold a sign-in open unless asked to.
  const [remember, setRemember] = useState(false)
  const [emailError, setEmailError] = useState<string | null>(null)
  const [cooldownEnd, setCooldownEnd] = useState<number | null>(null)
  const [cooldown, setCooldown] = useState(0)
  const [slow, setSlow] = useState(false)
  const [succeeded, setSucceeded] = useState(false)
  // Set when the second-factor step sent the person back here because its sign-in expired.
  const [challengeExpired, setChallengeExpired] = useState(false)
  // Read after mount: localStorage does not exist during server render.
  const [recents, setRecents] = useState<RecentLogin[]>([])

  useEffect(() => {
    setRecents(readRecentLogins())
    const handedOver = takeAuthEmail()
    if (handedOver) setEmail(handedOver)
  }, [])

  const [state, formAction, isPending] = useActionState(
    async (_prev: LoginState, formData: FormData): Promise<LoginState> => {
      const submittedPassword = formData.get('password')
      if (typeof submittedPassword !== 'string' || submittedPassword.length === 0) {
        return { error: { kind: 'passwordRequired', message: t('passwordRequired') } }
      }

      const parsedEmail = emailField(t('emailInvalid')).safeParse(formData.get('email'))
      if (!parsedEmail.success) {
        setEmailError(parsedEmail.error.issues[0]?.message ?? t('emailInvalid'))
        setDirection('back')
        setStep('email')
        return { error: null }
      }

      setChallengeExpired(false)
      const fromField = formData.get('from')
      const remembered = formData.get('remember') === 'on'
      const result = await signInAction(
        { email: parsedEmail.data, password: submittedPassword },
        typeof fromField === 'string' ? fromField : undefined,
        { remember: remembered },
      )

      if (!result.ok) {
        // An outage or a throttle is not the password's fault, so it is kept for the retry.
        if (result.errorKey !== 'signInFailed' && result.errorKey !== 'tooManyAttempts') {
          setPassword('')
        }
        if (result.errorKey === 'tooManyAttempts') {
          const seconds = result.retryAfter ?? DEFAULT_RETRY_AFTER_SECONDS
          setCooldownEnd(Date.now() + seconds * 1000)
        }
        return { error: { kind: result.errorKey, message: t(result.errorKey) } }
      }

      // A second factor is due: the code step comes next on this card, or, for an account that must
      // first set one up, the setup page. Not signed in yet either way.
      if ('mfa' in result) {
        if (result.mfa === 'code') {
          setPassword('')
          setStaggered(false)
          setDirection('forward')
          setStep('code')
        } else {
          onLoginSuccess(result.redirectTo)
        }
        return { error: null }
      }

      if (remembered) rememberRecentLogin(parsedEmail.data)
      setSucceeded(true)
      await new Promise((resolve) => setTimeout(resolve, SUCCESS_HOLD_MS))
      // The person left during the hold (e.g. clicked Forgot password): do not redirect them back.
      if (!mounted.current) return { error: null }
      onLoginSuccess(result.redirectTo)
      return { error: null }
    },
    INITIAL_STATE,
  )

  // Dismissal is keyed to the action result, so the next failed submit — a new state
  // object — shows its error again.
  const [dismissedState, setDismissedState] = useState<LoginState | null>(null)
  const [alertLeaving, setAlertLeaving] = useState(false)

  const error = state.error !== null && dismissedState !== state ? state.error : null
  const inlinePasswordError = error?.kind === 'passwordRequired' ? error : null
  const banner =
    error !== null && error.kind !== 'passwordRequired'
      ? error.kind === 'tooManyAttempts' && cooldownEnd === null
        ? null
        : error
      : null
  const passwordAtFault = error !== null && PASSWORD_FAULT_KINDS.has(error.kind) && !alertLeaving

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

  useEffect(() => {
    if (!isPending) {
      setSlow(false)
      return undefined
    }
    const id = setTimeout(() => setSlow(true), SLOW_SIGN_IN_MS)
    return () => clearTimeout(id)
  }, [isPending])

  useEffect(() => {
    if (state.error) passwordRef.current?.focus()
  }, [state])

  const validateEmail = (value: string): boolean => {
    const parsed = emailField(t('emailInvalid')).safeParse(value)
    if (parsed.success) {
      setEmailError(null)
      return true
    }
    setEmailError(parsed.error.issues[0]?.message ?? t('emailInvalid'))
    return false
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    if (step === 'password') return
    event.preventDefault()
    if (!validateEmail(email)) {
      emailRef.current?.focus()
      return
    }
    const parsed = emailField().safeParse(email)
    if (parsed.success) setEmail(parsed.data)
    setStaggered(false)
    setDirection('forward')
    setStep('password')
    onEmailActivity?.()
  }

  const handleChooseRecent = (chosen: string) => {
    setEmail(chosen)
    setEmailError(null)
    setStaggered(false)
    setDirection('forward')
    setStep('password')
    onEmailActivity?.()
  }

  const handleForgetRecent = (address: string) => {
    setRecents(forgetRecentLogin(address))
    emailRef.current?.focus()
  }

  const handleChangeEmail = () => {
    setDirection('back')
    setStep('email')
    setPassword('')
    setAlertLeaving(false)
    setDismissedState(state)
  }

  const handlePasswordChange = (value: string) => {
    setPassword(value)
    if (error === null) return
    if (error.kind === 'passwordRequired') {
      setDismissedState(state)
    } else if (PASSWORD_FAULT_KINDS.has(error.kind)) {
      setAlertLeaving(true)
    }
  }

  const itemClass = (extra: string) => `${extra}${staggered ? ' pt-auth__item' : ''}`.trim()

  const submitDisabled = isPending || cooldown > 0 || succeeded

  if (step === 'code') {
    return (
      <LoginTwoStepForm
        email={email}
        onVerified={(redirectTo) => {
          if (remember) rememberRecentLogin(email)
          onLoginSuccess(redirectTo)
        }}
        onRestart={(reason) => {
          setDirection('back')
          if (reason === 'expired') {
            setChallengeExpired(true)
            setStep('password')
          } else {
            setStep('email')
          }
        }}
      />
    )
  }

  return (
    <form
      ref={formRef}
      action={step === 'password' ? formAction : undefined}
      // Before hydration the email step has no handler, and a default GET would put the address
      // in the URL (history, logs, Referer); a POST keeps it in the body.
      method={step === 'password' ? undefined : 'post'}
      onSubmit={handleSubmit}
      className="pt-auth__form"
      noValidate
    >
      {from ? <input type="hidden" name="from" value={from} /> : null}

      {step === 'email' ? (
        <div
          key="email"
          className={staggered ? 'pt-auth__step' : `pt-auth__step pt-auth__step--${direction}`}
        >
          {recents.length > 0 ? (
            <section className="pt-auth__recents" aria-labelledby={`${uid}-recents`}>
              <h2 id={`${uid}-recents`} className="pt-auth__recents-title">
                {t('recentTitle')}
              </h2>
              <ul className="pt-auth__recents-list">
                {recents.map((recent) => (
                  <li key={recent.email} className="pt-auth__recent">
                    <button
                      type="button"
                      className="pt-auth__pick"
                      onClick={() => handleChooseRecent(recent.email)}
                    >
                      <span className="pt-auth__avatar" aria-hidden="true">
                        {recent.email.charAt(0).toUpperCase()}
                      </span>
                      <span className="pt-auth__email">{recent.email}</span>
                      <ArrowRight size={16} strokeWidth={2.25} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="pt-auth__forget"
                      onClick={() => handleForgetRecent(recent.email)}
                      aria-label={t('recentRemove', { email: recent.email })}
                    >
                      <X size={14} aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          <div className={itemClass('pt-fwrap')} style={stagger(0)}>
            <FloatingInput
              ref={emailRef}
              id={`${uid}-email`}
              label={t('emailLabel')}
              icon={<Mail size={18} strokeWidth={2} />}
              type="email"
              name="email"
              autoComplete="username"
              inputMode="email"
              autoCapitalize="none"
              spellCheck={false}
              autoFocus
              required
              value={email}
              onChange={(event) => {
                setEmail(event.target.value)
                if (emailError) setEmailError(null)
                onEmailActivity?.()
              }}
              onBlur={() => {
                if (email.length > 0) validateEmail(email)
              }}
              valid={email.length > 0 && !emailError && emailField().safeParse(email).success}
              aria-invalid={emailError ? true : undefined}
              aria-describedby={emailError ? emailErrorId : undefined}
            />
            {emailError ? <FieldError id={emailErrorId}>{emailError}</FieldError> : null}
          </div>

          <button
            type="submit"
            className={itemClass('pt-btn pt-btn--pri pt-btn--lg pt-btn--block')}
            style={stagger(1)}
          >
            {t('continue')}
            <ArrowRight size={16} strokeWidth={2.25} aria-hidden="true" />
          </button>

          <p className={itemClass('pt-auth__links')} style={stagger(2)}>
            {t('newOperator')} <Link href="/register">{t('registerLink')}</Link>
          </p>
        </div>
      ) : (
        <div key="password" className={`pt-auth__step pt-auth__step--${direction}`}>
          <div className="pt-auth__who">
            <span className="pt-auth__avatar" aria-hidden="true">
              {email.charAt(0).toUpperCase()}
            </span>
            <span className="pt-auth__email">{email}</span>
            <button
              type="button"
              className="pt-auth__who-change"
              onClick={handleChangeEmail}
              disabled={isPending}
            >
              {t('change')}
            </button>
          </div>

          {/* Credentials are paired by the browser only when a username field sits beside the
              password, so the address from step 1 travels in a visually hidden one. */}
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

          {challengeExpired && !banner ? (
            <AuthBanner id={alertId} tone="warn">
              <span>
                <strong>{t('challengeExpired')}</strong> {t('twoStep.challengeExpiredHint')}
              </span>
            </AuthBanner>
          ) : null}

          {banner ? (
            <AuthBanner
              id={alertId}
              tone={banner.kind === 'tooManyAttempts' ? 'warn' : 'error'}
              leaving={alertLeaving}
              onAnimationEnd={(event) => {
                if (alertLeaving && event.target === event.currentTarget) {
                  setDismissedState(state)
                  setAlertLeaving(false)
                }
              }}
            >
              {banner.kind === 'tooManyAttempts' ? (
                <span>
                  <strong>{t('tooManyAttempts')}</strong> {t('tooManyAttemptsHint')}
                </span>
              ) : banner.kind === 'invalidCredentials' ? (
                <span>
                  <strong>{banner.message}</strong> {t('invalidCredentialsHint')}
                </span>
              ) : banner.kind === 'signInFailed' ? (
                <span>
                  <strong>{banner.message}</strong> {t('signInFailedHint')}
                </span>
              ) : (
                <span>{banner.message}</span>
              )}
              {banner.kind === 'signInFailed' ? (
                <button
                  type="button"
                  className="pt-note__action pt-note__action--neutral"
                  onClick={() => formRef.current?.requestSubmit()}
                  disabled={isPending}
                >
                  {t('tryAgain')}
                </button>
              ) : null}
            </AuthBanner>
          ) : null}

          <PasswordField
            ref={passwordRef}
            id={`${uid}-password`}
            name="password"
            label={t('passwordLabel')}
            autoComplete="current-password"
            autoFocus
            disabled={isPending}
            value={password}
            onChange={handlePasswordChange}
            error={inlinePasswordError?.message ?? null}
            invalid={passwordAtFault}
            describedBy={passwordAtFault && banner ? alertId : undefined}
          />

          <label className="pt-check pt-check--sm pt-auth__remember">
            <input
              type="checkbox"
              name="remember"
              checked={remember}
              onChange={(event) => setRemember(event.target.checked)}
              disabled={isPending}
            />
            <span>{t('rememberMe')}</span>
          </label>

          <button
            type="submit"
            className={`pt-btn pt-btn--pri pt-btn--lg pt-btn--block${succeeded ? ' pt-btn--ok' : ''}`}
            disabled={submitDisabled}
            aria-busy={isPending && !succeeded}
          >
            {succeeded ? (
              <Check size={20} strokeWidth={2.6} aria-hidden="true" />
            ) : isPending ? (
              <Spinner size={16} />
            ) : null}
            {succeeded
              ? t('signedIn')
              : cooldown > 0
                ? t('tryAgainIn', { time: formatCountdown(cooldown) })
                : isPending
                  ? t('signingIn')
                  : t('signIn')}
          </button>

          {slow ? (
            <p className="pt-msg pt-msg--muted pt-msg--center" role="status">
              {t('takingLonger')}
            </p>
          ) : null}

          <p className="pt-auth__links">
            <Link href="/forgot-password" onClick={() => stashAuthEmail(email)}>
              {t('forgot')}
            </Link>
          </p>
        </div>
      )}
    </form>
  )
}
