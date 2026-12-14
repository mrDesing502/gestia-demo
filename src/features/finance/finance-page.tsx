import { LandmarkIcon, PlusIcon } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { FormAlert } from '@/components/form-alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useActiveBusiness } from '@/features/business/business-context'
import { errorMessage } from '@/lib/errors'
import { DeleteMovementDialog } from './delete-movement-dialog'
import { ExportMenu } from './export-menu'
import { FinanceFiltersBar } from './finance-filters'
import { useFinanceListQuery, useFinanceTotalsQuery, useManualCategoriesQuery } from './finance-queries'
import { FinanceListCard } from './finance-table'
import { FinanceTotalsCards } from './finance-totals'
import { MovementDialog } from './movement-dialog'
import { FINANCE_PAGE_SIZE, isFinanceMethod, isMovementType, type FinanceFilters, type FinanceRow } from './types'

const DATE = /^\d{4}-\d{2}-\d{2}$/

function readFilters(p: URLSearchParams): FinanceFilters {
  const type = p.get('tipo')
  const method = p.get('metodo')
  const from = p.get('desde') ?? ''
  const to = p.get('hasta') ?? ''
  return {
    type: isMovementType(type) ? type : null,
    category: (p.get('categoria') ?? '').slice(0, 60),
    method: isFinanceMethod(method) ? method : null,
    from: DATE.test(from) ? from : '',
    to: DATE.test(to) ? to : '',
    page: Math.max(1, Number(p.get('pagina')) || 1),
  }
}

type DialogState = { kind: 'form'; movement: FinanceRow | null } | { kind: 'delete'; movement: FinanceRow } | null

/** Movimientos de dinero en `/finanzas`. Filtros en la URL: `tipo`, `categoria`, `metodo`, `desde`, `hasta`, `pagina`. Solo dueño/admin (ruta y permisos). */
export default function FinancePage() {
  const { org } = useActiveBusiness()
  const [params, setParams] = useSearchParams()
  const filters = useMemo(() => readFilters(params), [params])
  const [dialog, setDialog] = useState<DialogState>(null)
  const movements = useFinanceListQuery(org.id, filters)
  const totals = useFinanceTotalsQuery(org.id, { category: filters.category, method: filters.method, from: filters.from, to: filters.to })
  const categories = useManualCategoriesQuery(org.id)

  const update = useCallback(
    (patch: Partial<FinanceFilters>) => {
      setParams(
        (prev) => {
          const next = { ...readFilters(prev), ...patch }
          if (!('page' in patch)) next.page = 1
          const out = new URLSearchParams()
          if (next.type) out.set('tipo', next.type)
          if (next.category) out.set('categoria', next.category)
          if (next.method) out.set('metodo', next.method)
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

  const total = movements.data?.total ?? 0
  const pages = Math.max(1, Math.ceil(total / FINANCE_PAGE_SIZE))
  const hasFilters = Boolean(filters.type || filters.category || filters.method || filters.from || filters.to)
  const first = total === 0 ? 0 : (filters.page - 1) * FINANCE_PAGE_SIZE + 1
  const last = Math.min(total, filters.page * FINANCE_PAGE_SIZE)
  const closeDialog = () => setDialog(null)

  return (
    <section className="flex flex-col gap-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">Finanzas</h1>
          <p className="text-sm text-muted-foreground">Ingresos y egresos. Las ventas y compras se registran solas; aquí agregas el resto.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <ExportMenu orgId={org.id} businessName={org.name} filters={filters} />
          <Button onClick={() => setDialog({ kind: 'form', movement: null })}>
            <PlusIcon data-icon="inline-start" aria-hidden="true" />
            Nuevo movimiento
          </Button>
        </div>
      </header>
      <FinanceTotalsCards totals={totals.data} />
      {totals.error ? <FormAlert message={`No pudimos calcular los totales. ${errorMessage(totals.error)}`} /> : null}
      <FinanceFiltersBar filters={filters} manualCategories={categories.data ?? []} onChange={update} />
      {movements.error ? <FormAlert message={`No pudimos cargar los movimientos. ${errorMessage(movements.error)}`} /> : null}
      {movements.isPending ? (
        <div className="flex flex-col gap-2" role="status" aria-label="Cargando movimientos">
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
        </div>
      ) : movements.data && movements.data.rows.length === 0 ? (
        <Card className="items-center gap-2 px-6 py-14 text-center">
          <LandmarkIcon className="size-8 text-muted-foreground" aria-hidden="true" />
          <p className="font-medium">{hasFilters ? 'No hay movimientos con esos filtros' : 'Aún no hay movimientos'}</p>
          <p className="max-w-sm text-sm text-muted-foreground">
            {hasFilters ? 'Prueba con otras fechas o quita algún filtro.' : 'Se llenará con tus ventas y compras, o registra un gasto o ingreso manual.'}
          </p>
          {hasFilters ? (
            <Button variant="outline" onClick={() => setParams(new URLSearchParams(), { replace: true })}>
              Quitar filtros
            </Button>
          ) : null}
        </Card>
      ) : movements.data ? (
        <>
          <FinanceListCard
            rows={movements.data.rows}
            onEdit={(movement) => setDialog({ kind: 'form', movement })}
            onDelete={(movement) => setDialog({ kind: 'delete', movement })}
          />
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
      <MovementDialog open={dialog?.kind === 'form'} movement={dialog?.kind === 'form' ? dialog.movement : null} orgId={org.id} categories={categories.data ?? []} onClose={closeDialog} />
      <DeleteMovementDialog orgId={org.id} movement={dialog?.kind === 'delete' ? dialog.movement : null} onClose={closeDialog} />
    </section>
  )
}
