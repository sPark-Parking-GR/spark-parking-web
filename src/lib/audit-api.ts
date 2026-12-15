import { apiFetch } from './api'

export interface AuditLogItem {
  id: string
  actorId: string | null
  actorName: string | null
  actorRole: string | null
  action: string
  entityType: string
  entityId: string
  entityLabel: string | null
  createdAt: string
}

export interface AuditLogListResponse {
  items: AuditLogItem[]
  total: number
  skip: number
  take: number
}

/** One entry with what the list leaves out. The API has already sanitised the payload. */
export interface AuditLogDetail extends AuditLogItem {
  payload: unknown
  ipAddress: string | null
  requestId: string | null
}

export interface AuditLogFilter {
  action?: string
  actorQuery?: string
  /** Every row one tenant's activity wrote, whatever entity it touched. */
  operatorId?: string
}

export const AUDIT_EXPORT_FORMATS = ['csv', 'json'] as const
export type AuditExportFormat = (typeof AUDIT_EXPORT_FORMATS)[number]

export function auditFilterQuery(filter: AuditLogFilter): URLSearchParams {
  const query = new URLSearchParams()
  if (filter.action) query.set('action', filter.action)
  if (filter.actorQuery) query.set('actorQuery', filter.actorQuery)
  if (filter.operatorId) query.set('operatorId', filter.operatorId)
  return query
}

export function listAuditLog(
  params: AuditLogFilter & { skip?: number; take?: number },
): Promise<AuditLogListResponse> {
  const query = auditFilterQuery(params)
  if (params.skip !== undefined) query.set('skip', String(params.skip))
  if (params.take !== undefined) query.set('take', String(params.take))
  const qs = query.toString()
  return apiFetch<AuditLogListResponse>(`/admin/audit-log${qs ? `?${qs}` : ''}`)
}

export function getAuditLogEntry(id: string): Promise<AuditLogDetail> {
  return apiFetch<AuditLogDetail>(`/admin/audit-log/${encodeURIComponent(id)}`)
}

export function auditExportPath(format: AuditExportFormat, filter: AuditLogFilter): string {
  const query = auditFilterQuery(filter)
  query.set('format', format)
  return `/admin/audit-log/export?${query.toString()}`
}
