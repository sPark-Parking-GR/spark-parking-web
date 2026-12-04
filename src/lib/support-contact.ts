import { z } from 'zod'
import { emailField } from './email-schema'

const supportEmailSchema = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
  emailField().optional(),
)

/** The address from NEXT_PUBLIC_SUPPORT_EMAIL; unset, empty or malformed all mean "no address". */
export function parseSupportEmail(raw: string | undefined): string | null {
  const parsed = supportEmailSchema.safeParse(raw)
  return parsed.success && parsed.data !== undefined ? parsed.data : null
}

export const SUPPORT_EMAIL = parseSupportEmail(process.env['NEXT_PUBLIC_SUPPORT_EMAIL'])

export function supportMailto(email: string | null = SUPPORT_EMAIL): string | null {
  return email === null ? null : `mailto:${email}`
}
