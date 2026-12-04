'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { ApiError, AuthRequiredError } from './api'
import { businessProfileSchema } from './business-profile-schema'
import type { BusinessProfileFieldErrors } from './business-profile-schema'
import { ONBOARDING_PATH } from './onboarding-gate'
import { completeOnboarding, updateOperatorProfile } from './onboarding-api'

export type BusinessProfileResult =
  | { ok: true }
  | { ok: false; errorKey: string; fieldErrors?: BusinessProfileFieldErrors; detail?: string }

const FIELDS = ['legalName', 'taxId', 'phone', 'website', 'billingAddress'] as const

function mapProfileError(err: unknown): BusinessProfileResult {
  if (err instanceof AuthRequiredError) redirect('/login')
  if (err instanceof ApiError) {
    if (err.status === 409 && err.code === 'TAX_ID_TAKEN') {
      return { ok: false, errorKey: 'taxIdTaken', fieldErrors: { taxId: 'taxIdTaken' } }
    }
    if (err.status === 409 && err.code === 'IDENTITY_LOCKED') {
      const field = err.field === 'legalName' ? 'legalName' : 'taxId'
      return {
        ok: false,
        errorKey: 'identityLocked',
        fieldErrors: { [field]: 'identityLocked' },
      }
    }
    if (err.status === 403) return { ok: false, errorKey: 'forbidden' }
    if (err.status === 400) {
      return { ok: false, errorKey: 'invalidData', detail: err.message || undefined }
    }
  }
  return { ok: false, errorKey: 'genericError' }
}

export async function saveBusinessProfileAction(
  _prev: BusinessProfileResult | null,
  formData: FormData,
): Promise<BusinessProfileResult> {
  const raw = Object.fromEntries(
    FIELDS.filter((field) => formData.has(field)).map((field) => [field, formData.get(field)]),
  )
  const parsed = businessProfileSchema.safeParse(raw)
  if (!parsed.success) {
    const fieldErrors: BusinessProfileFieldErrors = {}
    for (const issue of parsed.error.issues) {
      const key = issue.path[0]
      if (typeof key === 'string' && !(key in fieldErrors)) {
        fieldErrors[key as keyof BusinessProfileFieldErrors] = issue.message
      }
    }
    return { ok: false, errorKey: 'invalidData', fieldErrors }
  }

  const { legalName, taxId, phone, website, billingAddress } = parsed.data
  const locked = formData.get('lockedFields')
  const skip = new Set(typeof locked === 'string' ? locked.split(',') : [])

  try {
    await updateOperatorProfile({
      ...(skip.has('legalName') ? {} : { legalName }),
      ...(skip.has('taxId') ? {} : { taxId }),
      phone,
      website,
      billingAddress,
    })
  } catch (err) {
    return mapProfileError(err)
  }

  revalidatePath(ONBOARDING_PATH)
  redirect(ONBOARDING_PATH)
}

export async function completeOnboardingAction(): Promise<void> {
  try {
    await completeOnboarding()
  } catch (err) {
    if (err instanceof AuthRequiredError) redirect('/login')
    redirect(`${ONBOARDING_PATH}?step=done&error=1`)
  }
  revalidatePath('/dashboard', 'layout')
  redirect('/dashboard')
}
