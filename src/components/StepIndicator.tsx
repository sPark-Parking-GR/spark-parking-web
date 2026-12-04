import { useTranslations } from 'next-intl'
import { Stepper } from '@/components/portal/Stepper'

export type StepNumber = 1 | 2 | 3

const STEP_KEYS = ['confirm', 'email', 'choose'] as const

/**
 * The reset-link page reuses it with step three current, so `.pt-steps` carries its own colour
 * fallbacks for the auth shell, where the dashboard tokens do not exist.
 */
export function StepIndicator({ current }: { current: StepNumber }) {
  const t = useTranslations('profile.security')

  return (
    <Stepper
      steps={STEP_KEYS.map((key) => ({ key, label: t(`steps.${key}`) }))}
      current={current - 1}
      ariaLabel={t('stepsLabel')}
      doneLabel={t('stepDone')}
      caption={t('stepOf', { current, total: STEP_KEYS.length })}
    />
  )
}
