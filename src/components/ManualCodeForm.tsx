'use client'

import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import { useTranslations } from 'next-intl'
import { Spinner } from './Spinner'
import { Field, describedBy } from './portal/Field'
import { isValidAccessCode, normalizeAccessCode } from '@/lib/access-code'

interface Props {
  pending: boolean
  onSubmit: (code: string) => void
}

export function ManualCodeForm({ pending, onSubmit }: Props) {
  const t = useTranslations('scan.manual')
  const id = useId()
  const [value, setValue] = useState('')
  const [invalid, setInvalid] = useState(false)
  const error = invalid ? t('invalidFormat') : undefined

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const normalized = normalizeAccessCode(value)
    if (!isValidAccessCode(normalized)) {
      setInvalid(true)
      return
    }
    setInvalid(false)
    onSubmit(normalized)
  }

  return (
    <form className="pt-form" onSubmit={handleSubmit} noValidate>
      <Field id={id} label={t('label')} error={error}>
        <input
          id={id}
          className="pt-input pt-mono"
          value={value}
          onChange={(e) => {
            setValue(e.target.value)
            if (invalid) setInvalid(false)
          }}
          placeholder={t('placeholder')}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          disabled={pending}
          aria-invalid={invalid ? true : undefined}
          aria-describedby={describedBy(id, { error })}
        />
      </Field>
      <button
        type="submit"
        className="pt-btn pt-btn--pri pt-btn--block"
        disabled={pending || value.trim().length === 0}
        aria-busy={pending ? true : undefined}
      >
        {pending ? (
          <>
            <Spinner size={15} />
            {t('submitting')}
          </>
        ) : (
          t('submit')
        )}
      </button>
    </form>
  )
}
