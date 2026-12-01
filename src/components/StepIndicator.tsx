import { Check } from 'lucide-react'
import { useTranslations } from 'next-intl'

export type StepNumber = 1 | 2 | 3

const STEPS = [
  { n: 1, key: 'confirm' },
  { n: 2, key: 'email' },
  { n: 3, key: 'choose' },
] as const

/**
 * Presentational only: the page that owns the flow says which step is current. The reset-link
 * page reuses it with step three current, so `.pt-steps` carries its own colour fallbacks for
 * the auth shell, where the dashboard tokens do not exist.
 */
export function StepIndicator({ current }: { current: StepNumber }) {
  const t = useTranslations('profile.security')

  return (
    <div className="pt-steps">
      <ol className="pt-steps__list" aria-label={t('stepsLabel')}>
        {STEPS.map(({ n, key }) => {
          const state = current > n ? 'done' : current === n ? 'cur' : 'todo'
          return (
            <li
              key={n}
              className={`pt-step pt-step--${state}`}
              aria-current={state === 'cur' ? 'step' : undefined}
            >
              <span className="pt-step__dot" aria-hidden="true">
                {state === 'done' ? <Check size={16} strokeWidth={2.6} /> : n}
              </span>
              <span className="pt-step__text">
                {state === 'done' ? <span className="pt-sr">{t('stepDone')} </span> : null}
                {t(`steps.${key}`)}
              </span>
              {n < 3 ? <span className="pt-step__line" aria-hidden="true" /> : null}
            </li>
          )
        })}
      </ol>
      <p className="pt-steps__cap">{t('stepOf', { current, total: 3 })}</p>
    </div>
  )
}
