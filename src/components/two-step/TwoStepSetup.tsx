'use client'

import { useCallback, useEffect, useId, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { useTranslations } from 'next-intl'
import { Check, Copy, KeyRound, ShieldCheck } from 'lucide-react'
import { MFA_CODE_DIGITS } from '@spark/types'
import { FloatingInput } from '@/components/FloatingInput'
import { Spinner } from '@/components/Spinner'
import { Notice } from '@/components/portal/Notice'
import { QrCode } from './QrCode'
import { RecoveryCodesPanel } from './RecoveryCodesPanel'

type Failure = { ok: false; errorKey: string }

export type StartSetup = () => Promise<{ ok: true; otpauthUri: string; secret: string } | Failure>

export type ConfirmSetup = (
  code: string,
) => Promise<{ ok: true; recoveryCodes: string[] } | Failure>

interface Props {
  start: StartSetup
  confirm: ConfirmSetup
  /** The sign-in this setup belongs to is gone; the page decides where that leads. */
  onExpired?: () => void
  /** Shown with the recovery codes, above the button that leaves them. */
  codesNote?: ReactNode
  finishLabel: string
  onFinish: () => void
}

type Phase =
  | { kind: 'loading' }
  | { kind: 'failed'; errorKey: string }
  | { kind: 'scan'; otpauthUri: string; secret: string }
  | { kind: 'codes'; codes: string[] }

const CODE_PATTERN = new RegExp(`^\\d{${MFA_CODE_DIGITS}}$`)

function groupKey(secret: string): string {
  return secret.replace(/(.{4})(?=.)/g, '$1 ')
}

/**
 * Enrolling an authenticator, shared by the forced enrolment page and the profile card: a QR code
 * (and the same key to type), a code from the app to prove it, then the recovery codes, once.
 * The secret and the codes exist only in this component's state.
 */
export function TwoStepSetup({
  start,
  confirm,
  onExpired,
  codesNote,
  finishLabel,
  onFinish,
}: Props) {
  const t = useTranslations('twoStep')
  const uid = useId()
  const [phase, setPhase] = useState<Phase>({ kind: 'loading' })
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [showKey, setShowKey] = useState(false)
  const [keyCopied, setKeyCopied] = useState(false)
  const [saved, setSaved] = useState(false)
  const started = useRef(false)

  const begin = useCallback(async () => {
    setPhase({ kind: 'loading' })
    setError(null)
    setCode('')
    const result = await start()
    if (result.ok) {
      setPhase({ kind: 'scan', otpauthUri: result.otpauthUri, secret: result.secret })
    } else if (result.errorKey === 'challengeExpired' && onExpired) {
      onExpired()
    } else {
      setPhase({ kind: 'failed', errorKey: result.errorKey })
    }
  }, [start, onExpired])

  // Once per mount, StrictMode's rehearsal included: a second start would replace the secret
  // the QR code on screen was drawn from.
  useEffect(() => {
    if (started.current) return
    started.current = true
    void begin()
  }, [begin])

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const typed = code.trim()
    if (pending || !CODE_PATTERN.test(typed)) {
      setError(t('errors.codeInvalid'))
      return
    }
    setPending(true)
    setError(null)
    const result = await confirm(typed)
    setPending(false)
    if (result.ok) {
      setPhase({ kind: 'codes', codes: result.recoveryCodes })
      return
    }
    if (result.errorKey === 'challengeExpired' && onExpired) {
      onExpired()
      return
    }
    if (result.errorKey === 'setupExpired') {
      setPhase({ kind: 'failed', errorKey: result.errorKey })
      return
    }
    setCode('')
    setError(t(`errors.${result.errorKey}`))
  }

  const copyKey = async (secret: string) => {
    try {
      await navigator.clipboard.writeText(secret)
      setKeyCopied(true)
    } catch {
      setKeyCopied(false)
    }
  }

  if (phase.kind === 'loading') {
    return (
      <p className="pt-msg pt-msg--muted" role="status">
        <Spinner size={16} />
        {t('setup.loading')}
      </p>
    )
  }

  if (phase.kind === 'failed') {
    return (
      <div className="pt-stack">
        <Notice tone="bad" role="alert">
          {t(`errors.${phase.errorKey}`)}
        </Notice>
        <div className="pt-cluster">
          <button type="button" className="pt-btn pt-btn--ghost" onClick={() => void begin()}>
            {t('setup.retry')}
          </button>
        </div>
      </div>
    )
  }

  if (phase.kind === 'codes') {
    return (
      <div className="pt-stack">
        <b>{t('codes.title')}</b>
        <p className="pt-muted">{t('codes.hint')}</p>
        <RecoveryCodesPanel codes={phase.codes} />
        {codesNote}
        <label className="pt-check pt-check--sm">
          <input
            type="checkbox"
            checked={saved}
            onChange={(event) => setSaved(event.target.checked)}
          />
          <span>{t('codes.saved')}</span>
        </label>
        <button type="button" className="pt-btn pt-btn--pri" disabled={!saved} onClick={onFinish}>
          {finishLabel}
        </button>
      </div>
    )
  }

  const errorId = `${uid}-error`
  return (
    <form className="pt-stack" onSubmit={submit} noValidate>
      <b>{t('setup.scanTitle')}</b>
      <p className="pt-muted">{t('setup.scanHint')}</p>
      <QrCode value={phase.otpauthUri} label={t('setup.qrLabel')} />
      {showKey ? (
        <div className="pt-stack">
          <span className="pt-small">{t('setup.manualLabel')}</span>
          <code className="pt-secret">{groupKey(phase.secret)}</code>
          <div className="pt-cluster">
            <button
              type="button"
              className="pt-btn pt-btn--ghost pt-btn--sm"
              onClick={() => void copyKey(phase.secret)}
            >
              {keyCopied ? (
                <Check size={16} strokeWidth={2} aria-hidden="true" />
              ) : (
                <Copy size={16} strokeWidth={1.8} aria-hidden="true" />
              )}
              {keyCopied ? t('setup.keyCopied') : t('setup.copyKey')}
            </button>
          </div>
        </div>
      ) : (
        <button type="button" className="pt-tlink" onClick={() => setShowKey(true)}>
          <KeyRound size={14} strokeWidth={1.8} aria-hidden="true" />
          {t('setup.manualToggle')}
        </button>
      )}
      <div className="pt-fwrap">
        <FloatingInput
          id={`${uid}-code`}
          label={t('setup.codeLabel')}
          icon={<ShieldCheck size={18} strokeWidth={2} />}
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={MFA_CODE_DIGITS}
          pattern="[0-9]*"
          value={code}
          onChange={(event) => {
            setCode(event.target.value.replace(/\D/g, ''))
            if (error) setError(null)
          }}
          disabled={pending}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
        />
      </div>
      {error ? (
        <p id={errorId} className="pt-msg pt-msg--err" role="alert">
          {error}
        </p>
      ) : null}
      <button type="submit" className="pt-btn pt-btn--pri" disabled={pending} aria-busy={pending}>
        {pending ? <Spinner size={16} /> : null}
        {pending ? t('setup.confirming') : t('setup.confirm')}
      </button>
    </form>
  )
}
