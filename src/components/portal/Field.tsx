import { CircleAlert } from 'lucide-react'
import type { ReactNode } from 'react'
import { FieldInfo } from '@/components/FieldInfo'

/** The ids Field gives its help and error lines, for the control's aria-describedby. */
export function describedBy(
  id: string,
  parts: { help?: unknown; error?: unknown },
): string | undefined {
  const ids = [parts.error ? `${id}-error` : null, parts.help ? `${id}-help` : null].filter(Boolean)
  return ids.length > 0 ? ids.join(' ') : undefined
}

interface Props {
  /** The control's id; the label points at it. */
  id: string
  label: ReactNode
  info?: string
  required?: boolean
  help?: ReactNode
  error?: ReactNode
  className?: string
  children: ReactNode
}

/**
 * Label, control, error, help. The control is passed in as-is, so wire it up with
 * `aria-describedby={describedBy(id, { help, error })}` and `aria-invalid` when in error.
 */
export function Field({ id, label, info, required, help, error, className, children }: Props) {
  return (
    <div className={`pt-field${className ? ` ${className}` : ''}`}>
      <label className="pt-label" htmlFor={id}>
        {label}
        {required ? (
          <span className="pt-req" aria-hidden="true">
            *
          </span>
        ) : null}
        {info ? <FieldInfo text={info} /> : null}
      </label>
      {children}
      {error ? (
        <p className="pt-msg pt-msg--err" id={`${id}-error`} role="alert">
          <CircleAlert size={16} strokeWidth={1.8} aria-hidden="true" />
          <span>{error}</span>
        </p>
      ) : null}
      {help ? (
        <p className="pt-help" id={`${id}-help`}>
          {help}
        </p>
      ) : null}
    </div>
  )
}
