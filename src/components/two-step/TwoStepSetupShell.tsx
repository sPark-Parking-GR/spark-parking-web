'use client'

import Link from 'next/link'
import { useCallback, useState } from 'react'
import { useTranslations } from 'next-intl'
import { AuthNote, AuthShell } from '@/components/AuthShell'
import { PageTransitionReveal } from '@/components/PageTransitionReveal'
import { confirmTwoStepSetupAction, startTwoStepSetupAction } from '@/lib/mfa-sign-in-actions'
import { useAuthPageExit } from '@/lib/useAuthPageExit'
import { TwoStepSetup, type ConfirmSetup } from './TwoStepSetup'

/**
 * The enrolment an account whose role requires a second factor goes through before it gets a
 * session. Everything it does rides on the pending sign-in in the httpOnly cookie; once the code
 * checks out the session is set, and the recovery codes are shown before leaving.
 */
export function TwoStepSetupShell() {
  const t = useTranslations('twoStep')
  const tLogin = useTranslations('login')
  const { isExiting, triggerExit } = useAuthPageExit()
  const [expired, setExpired] = useState(false)
  const [redirectTo, setRedirectTo] = useState('/dashboard')

  const confirm = useCallback<ConfirmSetup>(async (code) => {
    const result = await confirmTwoStepSetupAction(code)
    if (result.ok) setRedirectTo(result.redirectTo)
    return result
  }, [])

  return (
    <>
      <PageTransitionReveal />
      <AuthShell
        titleId="two-step-title"
        title={t('page.title')}
        subtitle={expired ? undefined : t('page.context')}
        tagline={tLogin('tagline')}
        heroTitle={t('page.heroTitle')}
        heroSubtitle={t('page.heroSubtitle')}
        isExiting={isExiting}
        notice={
          expired ? (
            <AuthNote tone="warn" title={t('page.expired')} hint={t('page.expiredHint')} />
          ) : null
        }
      >
        {expired ? (
          <Link href="/login" className="pt-btn pt-btn--pri pt-btn--lg pt-btn--block">
            {t('page.backToSignIn')}
          </Link>
        ) : (
          <TwoStepSetup
            start={startTwoStepSetupAction}
            confirm={confirm}
            onExpired={() => setExpired(true)}
            finishLabel={t('codes.continue')}
            onFinish={() => triggerExit(redirectTo)}
          />
        )}
      </AuthShell>
    </>
  )
}
