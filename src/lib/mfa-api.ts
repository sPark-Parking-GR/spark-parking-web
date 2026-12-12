import type { MfaStatus } from '@spark/types'
import { apiFetch } from './api'

export function getMfaStatus(): Promise<MfaStatus> {
  return apiFetch<MfaStatus>('/auth/mfa')
}
