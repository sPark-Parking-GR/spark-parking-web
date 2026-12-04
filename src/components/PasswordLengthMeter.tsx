import { useTranslations } from 'next-intl'

// Length-only on purpose: the policy is a length floor, and "longer is stronger than
// complicated" is the message. 8 is acceptable, 12 good, 16 and over strong.
function levelFor(length: number): 'short' | 'ok' | 'good' | 'strong' {
  if (length >= 16) return 'strong'
  if (length >= 12) return 'good'
  if (length >= 8) return 'ok'
  return 'short'
}

const SCORE = { short: 1, ok: 2, good: 3, strong: 4 } as const

export function PasswordLengthMeter({
  password,
  segmented = false,
}: {
  password: string
  // Bars with the caption row beneath them (the profile and reset-password pages); off draws the
  // compact meter with the level at the right edge.
  segmented?: boolean
}) {
  const t = useTranslations('password')
  if (password === '') return null
  const level = levelFor(password.length)

  return (
    <div
      className={`pt-strength${segmented ? '' : ' pt-strength--inline'}`}
      data-s={SCORE[level]}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={4}
      aria-valuenow={SCORE[level]}
      aria-label={t('meterLabel')}
    >
      <div className="pt-strength__bars" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
      </div>
      <div className="pt-strength__row">
        <span>{t('meterLabel')}</span>
        <b aria-live="polite">{t(`length.${level}`)}</b>
      </div>
    </div>
  )
}
