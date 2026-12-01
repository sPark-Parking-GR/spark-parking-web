'use client'

import { useState } from 'react'
import { Field, describedBy } from './Field'

interface Props {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  required?: boolean
  placeholder?: string
  disabled?: boolean
  maxLength?: number
  invalid?: boolean
  /** Shown once the field has been touched, so an untouched dialog opens without an error. */
  invalidMessage?: string
}

export function TextareaField({
  id,
  label,
  value,
  onChange,
  required,
  placeholder,
  disabled,
  maxLength,
  invalid,
  invalidMessage,
}: Props) {
  const [touched, setTouched] = useState(false)
  const error = invalid && touched ? invalidMessage : undefined

  return (
    <Field id={id} label={label} required={required} error={error}>
      <textarea
        id={id}
        className="pt-input"
        value={value}
        placeholder={placeholder}
        maxLength={maxLength}
        disabled={disabled}
        aria-required={required ? true : undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, { error })}
        onChange={(e) => {
          setTouched(true)
          onChange(e.target.value)
        }}
        onBlur={() => setTouched(true)}
      />
    </Field>
  )
}
