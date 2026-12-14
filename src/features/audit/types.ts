import type { AuditAction } from './labels'

export const AUDIT_PAGE_SIZE = 50

export type AuditFilters = {
  table: string
  action: AuditAction | null
  user: string
  from: string
  to: string
  page: number
}

export type AuditRow = {
  id: string
  action: AuditAction
  table: string
  recordId: string | null
  userId: string | null
  author: string
  createdAt: string
  diff: unknown
}
