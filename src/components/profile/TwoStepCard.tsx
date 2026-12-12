'use client'

import { useId, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { KeyRound, RefreshCw, ShieldCheck, ShieldOff } from 'lucide-react'
import { MFA_CODE_DIGITS, type MfaStatus } from '@spark/types'
import { Card, CardHead } from '@/components/portal/Card'
import { ConfirmDialog } from '@/components/portal/ConfirmDialog'
import { Field } from '@/components/portal/Field'
import { Notice } from '@/components/portal/Notice'
import { StatusPill } from '@/components/portal/StatusPill'
import { useConfirmAction } from '@/components/portal/useConfirmAction'
import { RecoveryCodesPanel } from '@/components/two-step/RecoveryCodesPanel'
import { TwoStepSetup } from '@/components/two-step/TwoStepSetup'
import {
  confirmOwnTwoStepSetupAction,
  disableTwoStepAction,
  regenerateRecoveryCodesAction,
  startOwnTwoStepSetupAction,
} from '@/lib/mfa-actions'
import { useDashboardFormatters } from '@/lib/use-dashboard-formatters'

const CODE_PATTERN = new RegExp(`^\\d{${MFA_CODE_DIGITS}}$`)

/**
 * The caller's own second factor. Turning it on ends this session (it never proved the new
 * factor), so setup finishes on the sign-in page; turning it off and new recovery codes both
 * need a code. Off is not offered while the role requires it — the API refuses it anyway.
 */
export function TwoStepCard({ status }: { status: MfaStatus | null }) {
  const t = useTranslations('twoStep')
  const tCommon = useTranslations('adminLifecycle')
  const format = useDashboardFormatters()
  const router = useRouter()
  const uid = useId()
  const [settingUp, setSettingUp] = useState(false)
  const [newCodes, setNewCodes] = useState<string[] | null>(null)
  const [regenerateCode, setRegenerateCode] = useState('')
  const [disableMode, setDisableMode] = useState<'code' | 'recovery'>('code')
  const [disableValue, setDisableValue] = useState('')

  const regenerate = useConfirmAction({
    successMessage: t('card.newCodesTitle'),
    run: async () => {
      const result = await regenerateRecoveryCodesAction(regenerateCode.trim())
      if (!result.ok) return { ok: false, error: t(`errors.${result.errorKey}`) }
      setNewCodes(result.recoveryCodes)
      return { ok: true }
    },
  })

  const disable = useConfirmAction({
    successMessage: t('card.disabled'),
    onSuccess: () => router.refresh(),
    run: async () => {
      const value = disableValue.trim()
      const result = await disableTwoStepAction(
        disableMode === 'code' ? { code: value } : { recoveryCode: value },
      )
      if (!result.ok) return { ok: false, error: t(`errors.${result.errorKey}`) }
      return { ok: true }
    },
  })

  const pill = status?.enabled ? (
    <StatusPill tone="good" icon={<ShieldCheck size={13} strokeWidth={2.4} />}>
      {t('card.statusOn')}
    </StatusPill>
  ) : (
    <StatusPill tone="neutral">{t('card.statusOff')}</StatusPill>
  )

  return (
    <Card index={3} labelledBy="profile-two-step-title">
      <CardHead
        icon={<ShieldCheck size={20} strokeWidth={1.8} />}
        tone="green"
        title={t('card.heading')}
        titleId="profile-two-step-title"
        sub={t('card.description')}
        actions={status ? pill : undefined}
      />
      <div className="pt-cbody pt-stack">
        {status === null ? (
          <p className="pt-muted">{t('card.loadError')}</p>
        ) : settingUp ? (
          <TwoStepSetup
            start={startOwnTwoStepSetupAction}
            confirm={confirmOwnTwoStepSetupAction}
            codesNote={<Notice tone="info">{t('card.signInAgain')}</Notice>}
            finishLabel={t('card.signInAgainButton')}
            onFinish={() => router.replace('/login')}
          />
        ) : newCodes ? (
          <>
            <b>{t('card.newCodesTitle')}</b>
            <p className="pt-muted">{t('codes.hint')}</p>
            <RecoveryCodesPanel codes={newCodes} />
            <div className="pt-cluster">
              <button
                type="button"
                className="pt-btn pt-btn--pri"
                onClick={() => setNewCodes(null)}
              >
                {t('card.done')}
              </button>
            </div>
          </>
        ) : status.enabled ? (
          <>
            <p className="pt-muted">
              {status.enabledAt
                ? t('card.since', {
                    date: format.dateTime(new Date(status.enabledAt), {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    }),
                  })
                : null}{' '}
              {t('card.recoveryLeft', { count: status.recoveryCodesRemaining })}
            </p>
            {status.required ? <Notice tone="info">{t('card.required')}</Notice> : null}
            <div className="pt-cluster">
              <button
                type="button"
                className="pt-btn pt-btn--ghost"
                onClick={() => {
                  setRegenerateCode('')
                  regenerate.openDialog()
                }}
              >
                <RefreshCw size={16} strokeWidth={1.8} aria-hidden="true" />
                {t('card.regenerate')}
              </button>
              {status.required ? null : (
                <button
                  type="button"
                  className="pt-btn pt-btn--danger-soft"
                  onClick={() => {
                    setDisableMode('code')
                    setDisableValue('')
                    disable.openDialog()
                  }}
                >
                  <ShieldOff size={16} strokeWidth={1.8} aria-hidden="true" />
                  {t('card.disable')}
                </button>
              )}
            </div>
          </>
        ) : (
          <div className="pt-cluster">
            <button type="button" className="pt-btn pt-btn--pri" onClick={() => setSettingUp(true)}>
              <KeyRound size={16} strokeWidth={1.8} aria-hidden="true" />
              {t('card.setUp')}
            </button>
          </div>
        )}
      </div>

      <ConfirmDialog
        {...regenerate.dialogProps}
        title={t('card.regenerateTitle')}
        text={t('card.regenerateText')}
        cancelLabel={tCommon('cancel')}
        confirmLabel={t('card.regenerateConfirm')}
        pendingLabel={t('card.regenerating')}
        confirmDisabled={!CODE_PATTERN.test(regenerateCode.trim())}
      >
        <Field id={`${uid}-regenerate`} label={t('card.codeLabel')}>
          <input
            id={`${uid}-regenerate`}
            className="pt-input"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={MFA_CODE_DIGITS}
            value={regenerateCode}
            onChange={(event) => setRegenerateCode(event.target.value.replace(/\D/g, ''))}
            disabled={regenerate.dialogProps.pending}
          />
        </Field>
      </ConfirmDialog>

      <ConfirmDialog
        {...disable.dialogProps}
        title={t('card.disableTitle')}
        text={t('card.disableText')}
        tone="danger"
        cancelLabel={tCommon('cancel')}
        confirmLabel={t('card.disableConfirm')}
        pendingLabel={t('card.disabling')}
        confirmDisabled={
          disableMode === 'code'
            ? !CODE_PATTERN.test(disableValue.trim())
            : disableValue.trim().length < 10
        }
      >
        <Field
          id={`${uid}-disable`}
          label={disableMode === 'code' ? t('card.codeLabel') : t('card.recoveryLabel')}
        >
          <input
            id={`${uid}-disable`}
            key={disableMode}
            className="pt-input"
            inputMode={disableMode === 'code' ? 'numeric' : 'text'}
            autoComplete={disableMode === 'code' ? 'one-time-code' : 'off'}
            autoCapitalize="characters"
            spellCheck={false}
            maxLength={disableMode === 'code' ? MFA_CODE_DIGITS : 32}
            value={disableValue}
            onChange={(event) =>
              setDisableValue(
                disableMode === 'code' ? event.target.value.replace(/\D/g, '') : event.target.value,
              )
            }
            disabled={disable.dialogProps.pending}
          />
        </Field>
        <button
          type="button"
          className="pt-tlink"
          onClick={() => {
            setDisableMode((mode) => (mode === 'code' ? 'recovery' : 'code'))
            setDisableValue('')
          }}
          disabled={disable.dialogProps.pending}
        >
          {disableMode === 'code' ? t('card.useRecovery') : t('card.useCode')}
        </button>
      </ConfirmDialog>
    </Card>
  )
}
