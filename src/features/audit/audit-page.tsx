import { HistoryIcon } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { FormAlert } from '@/components/form-alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useActiveBusiness } from '@/features/business/business-context'
import { useMembersQuery } from '@/features/settings/settings-queries'
import { errorMessage } from '@/lib/errors'
import { AuditDetailDialog } from './audit-detail-dialog'
import { AuditFiltersBar } from './audit-filters'
import { useAuditQuery } from './audit-queries'
import { AuditListCard } from './audit-table'
import { isAuditAction } from './labels'
import { AUDIT_PAGE_SIZE, type AuditFilters, type AuditRow } from './types'

const DATE = /^\d{4}-\d{2}-\d{2}$/
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function readFilters(p: URLSearchParams): AuditFilters {
  const action = p.get('accion')
  const user = p.get('usuario') ?? ''
  const from = p.get('desde') ?? ''
  const to = p.get('hasta') ?? ''
  return {
    table: (p.get('modulo') ?? '').slice(0, 60),
    action: isAuditAction(action) ? action : null,
    user: UUID.test(user) ? user : '',
    from: DATE.test(from) ? from : '',
    to: DATE.test(to) ? to : '',
    page: Math.max(1, Number(p.get('pagina')) || 1),
  }
}

/** Historial de cambios en `/auditoria`. Filtros en la URL: `modulo`, `accion`, `usuario`, `desde`, `hasta`, `pagina`. Solo owner/admin. */
export default function AuditPage() {
  const { org } = useActiveBusiness()
  const [params, setParams] = useSearchParams()
  const filters = useMemo(() => readFilters(params), [params])
  const [selected, setSelected] = useState<AuditRow | null>(null)
  const audit = useAuditQuery(org.id, filters)
  const members = useMembersQuery(org.id)

  const update = useCallback(
    (patch: Partial<AuditFilters>) => {
      setParams(
        (prev) => {
          const next = { ...readFilters(prev), ...patch }
          if (!('page' in patch)) next.page = 1
          const out = new URLSearchParams()
          if (next.table) out.set('modulo', next.table)
          if (next.action) out.set('accion', next.action)
          if (next.user) out.set('usuario', next.user)
          if (next.from) out.set('desde', next.from)
          if (next.to) out.set('hasta', next.to)
          if (next.page > 1) out.set('pagina', String(next.page))
          return out
        },
        { replace: true },
      )
    },
    [setParams],
  )

  const total = audit.data?.total ?? 0
  const pages = Math.max(1, Math.ceil(total / AUDIT_PAGE_SIZE))
  const hasFilters = Boolean(filters.table || filters.action || filters.user || filters.from || filters.to)
  const first = total === 0 ? 0 : (filters.page - 1) * AUDIT_PAGE_SIZE + 1
  const last = Math.min(total, filters.page * AUDIT_PAGE_SIZE)

  return (
    <section className="flex flex-col gap-4">
      <header>
        <h1 className="text-xl font-semibold">Auditoría</h1>
        <p className="text-sm text-muted-foreground">Quién cambió qué y cuándo en tu negocio.</p>
      </header>
      <AuditFiltersBar filters={filters} members={members.data ?? []} onChange={update} />
      {audit.error ? <FormAlert message={`No pudimos cargar el historial. ${errorMessage(audit.error)}`} /> : null}
      {audit.isPending ? (
        <div className="flex flex-col gap-2" role="status" aria-label="Cargando historial">
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
        </div>
      ) : audit.data && audit.data.rows.length === 0 ? (
        <Card className="items-center gap-2 px-6 py-14 text-center">
          <HistoryIcon className="size-8 text-muted-foreground" aria-hidden="true" />
          <p className="font-medium">{hasFilters ? 'No hay cambios con esos filtros' : 'Aún no hay cambios registrados'}</p>
          <p className="max-w-sm text-sm text-muted-foreground">
            {hasFilters ? 'Prueba con otras fechas o quita algún filtro.' : 'Aquí aparecerá cada alta, edición y eliminación que hagas.'}
          </p>
          {hasFilters ? (
            <Button variant="outline" onClick={() => setParams(new URLSearchParams(), { replace: true })}>
              Quitar filtros
            </Button>
          ) : null}
        </Card>
      ) : audit.data ? (
        <>
          <AuditListCard rows={audit.data.rows} onOpen={setSelected} />
          <nav aria-label="Paginación" className="flex items-center justify-between gap-2 text-sm">
            <p className="text-muted-foreground" aria-live="polite">
              {first}–{last} de {total}
            </p>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" disabled={filters.page <= 1} onClick={() => update({ page: filters.page - 1 })}>
                Anterior
              </Button>
              <span className="text-muted-foreground tabular-nums">
                {filters.page} / {pages}
              </span>
              <Button variant="outline" size="sm" disabled={filters.page >= pages} onClick={() => update({ page: filters.page + 1 })}>
                Siguiente
              </Button>
            </div>
          </nav>
        </>
      ) : null}
      <AuditDetailDialog row={selected} onClose={() => setSelected(null)} />
    </section>
  )
}
