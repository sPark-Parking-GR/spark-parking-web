import type { ReactNode } from 'react'
import { Field, describedBy } from './Field'

interface Props {
  id: string
  label: string
  info?: string
  help?: ReactNode
  /** The number as typed; empty while the field is switched off. */
  value: string
  onChange: (value: string) => void
  /** The "no value" state (unlimited, no discount): the number is disabled while it is on. */
  off: boolean
  onOffChange: (off: boolean) => void
  offLabel: string
  placeholder?: string
  min?: number
  max?: number
  step?: number
  inputMode?: 'decimal' | 'numeric'
}

/** A number that may instead be switched off with a checkbox, e.g. a limit with "Unlimited". */
export function NullableNumberField({
  id,
  label,
  info,
  help,
  value,
  onChange,
  off,
  onOffChange,
  offLabel,
  placeholder,
  min = 0,
  max,
  step = 1,
  inputMode,
}: Props) {
  return (
    <Field id={id} label={label} info={info} help={help}>
      <div className="pt-cluster">
        <input
          id={id}
          type="number"
          className="pt-input pt-grow"
          min={min}
          max={max}
          step={step}
          inputMode={inputMode}
          value={value}
          placeholder={placeholder}
          disabled={off}
          aria-describedby={describedBy(id, { help })}
          onChange={(e) => onChange(e.target.value)}
        />
        <label className="pt-check">
          <input
            type="checkbox"
            checked={off}
            aria-label={`${offLabel}: ${label}`}
            onChange={(e) => onOffChange(e.target.checked)}
          />
          {offLabel}
        </label>
      </div>
    </Field>
  )
}
