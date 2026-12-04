import { FieldInfo } from '@/components/FieldInfo'
import type { ReactNode } from 'react'

interface Props {
  id: string
  label: string
  info?: string
  help?: ReactNode
  checked: boolean
  disabled?: boolean
  onChange: (checked: boolean) => void
}

/** A labelled on/off switch with an optional info tooltip and help line. */
export function SwitchField({ id, label, info, help, checked, disabled, onChange }: Props) {
  return (
    <div className="pt-field">
      <div className="pt-cluster">
        <label className="pt-check" htmlFor={id}>
          <input
            id={id}
            type="checkbox"
            role="switch"
            className="pt-switch"
            checked={checked}
            disabled={disabled}
            aria-describedby={help ? `${id}-help` : undefined}
            onChange={(e) => onChange(e.target.checked)}
          />
          {label}
        </label>
        {info ? <FieldInfo text={info} /> : null}
      </div>
      {help ? (
        <p className="pt-help" id={`${id}-help`}>
          {help}
        </p>
      ) : null}
    </div>
  )
}
