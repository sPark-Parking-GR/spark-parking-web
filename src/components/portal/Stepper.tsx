import { Check } from 'lucide-react'
import type { CSSProperties } from 'react'

export interface StepperStep {
  key: string
  label: string
}

interface Props {
  steps: StepperStep[]
  /** Zero-based index of the current step; everything before it renders as done. */
  current: number
  ariaLabel: string
  doneLabel: string
  /** Short caption shown instead of the labels when the column is narrow, e.g. "Step 2 of 4". */
  caption: string
}

/**
 * Presentational step indicator for a flow that spans pages or screens. The page that owns
 * the flow says which step is current; this knows nothing about routing or translation.
 */
export function Stepper({ steps, current, ariaLabel, doneLabel, caption }: Props) {
  return (
    <div className="pt-steps" style={{ '--steps': steps.length } as CSSProperties}>
      <ol className="pt-steps__list" aria-label={ariaLabel}>
        {steps.map((step, index) => {
          const state = current > index ? 'done' : current === index ? 'cur' : 'todo'
          return (
            <li
              key={step.key}
              className={`pt-step pt-step--${state}`}
              aria-current={state === 'cur' ? 'step' : undefined}
            >
              <span className="pt-step__dot" aria-hidden="true">
                {state === 'done' ? <Check size={16} strokeWidth={2.6} /> : index + 1}
              </span>
              <span className="pt-step__text">
                {state === 'done' ? <span className="pt-sr">{doneLabel} </span> : null}
                {step.label}
              </span>
              {index < steps.length - 1 ? (
                <span className="pt-step__line" aria-hidden="true" />
              ) : null}
            </li>
          )
        })}
      </ol>
      <p className="pt-steps__cap">{caption}</p>
    </div>
  )
}
