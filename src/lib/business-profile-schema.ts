import { z } from 'zod'

const optionalText = (max: number, tooLong: string) =>
  z.string().trim().max(max, tooLong).optional().default('')

export const businessProfileSchema = z.object({
  legalName: z.string().trim().min(2, 'legalNameRequired').max(200, 'legalNameTooLong'),
  taxId: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9][A-Z0-9 ./-]{1,31}$/, 'taxIdInvalid'),
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9][0-9 ()-]{5,24}$/, 'phoneInvalid'),
  website: z
    .string()
    .trim()
    .max(200, 'websiteInvalid')
    .optional()
    .default('')
    .refine((value) => {
      if (value === '') return true
      try {
        const url = new URL(value)
        return url.protocol === 'http:' || url.protocol === 'https:'
      } catch {
        return false
      }
    }, 'websiteInvalid'),
  billingAddress: optionalText(500, 'billingAddressTooLong'),
})

export type BusinessProfileValues = z.infer<typeof businessProfileSchema>

export type BusinessProfileField = keyof BusinessProfileValues

export type BusinessProfileFieldErrors = Partial<Record<BusinessProfileField, string>>

// Identity is frozen once the business has been reviewed; only a previously empty field can
// still be filled in, which is why a locked field needs a value to be locked at all.
export function lockedIdentityFields(
  operatorStatus: 'PENDING' | 'VERIFIED' | 'SUSPENDED',
  profile: { legalName: string | null; taxId: string | null },
): { legalName: boolean; taxId: boolean } {
  const past = operatorStatus !== 'PENDING'
  const has = (value: string | null) => value !== null && value.trim() !== ''
  return { legalName: past && has(profile.legalName), taxId: past && has(profile.taxId) }
}
