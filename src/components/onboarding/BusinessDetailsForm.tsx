'use client'

import { useActionState, useState } from 'react'
import { useTranslations } from 'next-intl'
import { Building2 } from 'lucide-react'
import { Card, CardHead } from '@/components/portal/Card'
import { Field, describedBy } from '@/components/portal/Field'
import { Notice } from '@/components/portal/Notice'
import { Spinner } from '@/components/Spinner'
import { supportTags } from '@/components/support-tags'
import { saveBusinessProfileAction } from '@/lib/onboarding-actions'
import type { BusinessProfileResult } from '@/lib/onboarding-actions'
import type { BusinessProfileField } from '@/lib/business-profile-schema'

export interface BusinessDetailsValues {
  legalName: string
  taxId: string
  phone: string
  website: string
  billingAddress: string
}

interface Props {
  initial: BusinessDetailsValues
  /** Identity fields the API will no longer let this operator change (set and past review). */
  locked: { legalName: boolean; taxId: boolean }
}

export function BusinessDetailsForm({ initial, locked }: Props) {
  const t = useTranslations('setup.business')
  const [state, formAction, pending] = useActionState<BusinessProfileResult | null, FormData>(
    saveBusinessProfileAction,
    null,
  )
  const [values, setValues] = useState(initial)

  const failure = state && !state.ok ? state : null
  const set = (field: BusinessProfileField) => (value: string) =>
    setValues((prev) => ({ ...prev, [field]: value }))
  const error = (field: BusinessProfileField) => {
    const key = failure?.fieldErrors?.[field]
    return key ? t.rich(`errors.${key}`, supportTags()) : undefined
  }

  const lockedFields = (['legalName', 'taxId'] as const).filter((field) => locked[field])

  const input = (
    field: BusinessProfileField,
    props: { type?: string; autoComplete?: string; required?: boolean; maxLength: number },
  ) => {
    const id = `business-${field}`
    const help = locked[field as 'legalName' | 'taxId']
      ? t.rich('lockedHint', supportTags())
      : t(`help.${field}`)
    return (
      <Field
        id={id}
        label={t(`fields.${field}`)}
        required={props.required}
        error={error(field)}
        help={help}
      >
        <input
          id={id}
          name={field}
          className="pt-input"
          type={props.type ?? 'text'}
          autoComplete={props.autoComplete}
          maxLength={props.maxLength}
          value={values[field]}
          onChange={(e) => set(field)(e.target.value)}
          readOnly={locked[field as 'legalName' | 'taxId']}
          aria-invalid={error(field) ? true : undefined}
          aria-describedby={describedBy(id, { help, error: error(field) })}
          disabled={pending}
        />
      </Field>
    )
  }

  return (
    <form action={formAction} noValidate>
      <Card labelledBy="business-details-title">
        <CardHead
          titleId="business-details-title"
          icon={<Building2 size={20} strokeWidth={1.8} />}
          tone="blue"
          title={t('title')}
          sub={t('sub')}
        />
        <div className="pt-cbody pt-form">
          <input type="hidden" name="lockedFields" value={lockedFields.join(',')} />
          {failure && !failure.fieldErrors ? (
            <Notice tone="bad" role="alert">
              {failure.detail ?? t.rich(`errors.${failure.errorKey}`, supportTags())}
            </Notice>
          ) : null}
          <div className="pt-grid2">
            {input('legalName', { required: true, maxLength: 200, autoComplete: 'organization' })}
            {input('taxId', { required: true, maxLength: 32 })}
          </div>
          <div className="pt-grid2">
            {input('phone', { required: true, type: 'tel', autoComplete: 'tel', maxLength: 25 })}
            {input('website', { type: 'url', autoComplete: 'url', maxLength: 200 })}
          </div>
          {input('billingAddress', { maxLength: 500, autoComplete: 'street-address' })}
        </div>
        <div className="pt-cfoot">
          <span />
          <div className="pt-btns">
            <button
              type="submit"
              className="pt-btn pt-btn--pri pt-btn--lg"
              disabled={pending}
              aria-busy={pending}
            >
              {pending ? <Spinner size={16} /> : null}
              {pending ? t('saving') : t('continue')}
            </button>
          </div>
        </div>
      </Card>
    </form>
  )
}
