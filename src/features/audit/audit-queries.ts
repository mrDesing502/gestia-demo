import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { byText, getDb, newestFirst, run, selectRows } from '@/demo'
import { guatemalaDayRange } from '@/lib/format'
import { isAuditAction } from './labels'
import { AUDIT_PAGE_SIZE, type AuditFilters, type AuditRow } from './types'

export type AuditPage = { rows: AuditRow[]; total: number }

export function useAuditQuery(orgId: string, filters: AuditFilters) {
  return useQuery({
    queryKey: ['audit', orgId, filters],
    placeholderData: keepPreviousData,
    queryFn: (): Promise<AuditPage> =>
      run(() => {
        const fromMs = filters.from ? Date.parse(guatemalaDayRange(filters.from).from) : null
        const toMs = filters.to ? Date.parse(guatemalaDayRange(filters.to).to) : null
        const matching = selectRows('audit_log')
          .filter((r) => {
            if (filters.table && r.table_name !== filters.table) return false
            if (filters.action && r.action !== filters.action) return false
            if (filters.user && r.user_id !== filters.user) return false
            const at = Date.parse(r.created_at)
            if (fromMs !== null && at < fromMs) return false
            if (toMs !== null && at > toMs) return false
            return true
          })
          .toSorted((a, b) => newestFirst(a.created_at, b.created_at) || byText(a.id, b.id))
        const start = (filters.page - 1) * AUDIT_PAGE_SIZE
        const names = new Map(getDb().profiles.map((p) => [p.id, p.full_name]))
        const rows = matching.slice(start, start + AUDIT_PAGE_SIZE).flatMap((r): AuditRow[] =>
          isAuditAction(r.action)
            ? [
                {
                  id: r.id,
                  action: r.action,
                  table: r.table_name,
                  recordId: r.record_id,
                  userId: r.user_id,
                  author: r.user_id ? names.get(r.user_id) || 'Usuario sin nombre' : 'Sistema',
                  createdAt: r.created_at,
                  diff: r.diff,
                },
              ]
            : [],
        )
        return { rows, total: matching.length }
      }),
  })
}
