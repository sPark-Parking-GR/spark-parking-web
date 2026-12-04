import { getTranslations } from 'next-intl/server'
import { Stepper } from '@/components/portal/Stepper'
import { WIZARD_STEPS } from '@/lib/onboarding-gate'
import type { WizardStep } from '@/lib/onboarding-gate'

export async function WizardStepper({ current }: { current: WizardStep }) {
  const t = await getTranslations('setup')
  const index = WIZARD_STEPS.indexOf(current)
  return (
    <Stepper
      steps={WIZARD_STEPS.map((key) => ({ key, label: t(`steps.${key}`) }))}
      current={index}
      ariaLabel={t('stepsLabel')}
      doneLabel={t('stepDone')}
      caption={t('stepOf', { current: index + 1, total: WIZARD_STEPS.length })}
    />
  )
}
