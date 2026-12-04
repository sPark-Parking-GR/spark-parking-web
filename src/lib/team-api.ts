import { apiFetch } from './api'
import type { MyOperatorMembership, TeamMemberInvite, TeamMemberSummary } from './team-types'

export function getOperatorMembers(operatorId: string): Promise<TeamMemberSummary[]> {
  return apiFetch<TeamMemberSummary[]>(`/operators/${operatorId}/members`)
}

export function listMemberInvites(): Promise<TeamMemberInvite[]> {
  return apiFetch<TeamMemberInvite[]>('/invites')
}

/**
 * The session carries no operator id for an operator role, and `GET
 * /operators/:operatorId/members` needs one in the URL, so it comes from the caller's own
 * membership list. The first operator they ADMINISTER is used: the team surface is
 * single-operator, and a membership the caller only holds as staff would be refused anyway.
 */
export async function getMyAdminOperatorId(): Promise<string | null> {
  const memberships = await apiFetch<MyOperatorMembership[]>('/operators/mine')
  return memberships.find((m) => m.role === 'ADMIN')?.operatorId ?? null
}
