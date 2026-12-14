import { PlusIcon, ReceiptTextIcon } from 'lucide-react'
import { useCallback, useMemo } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { FormAlert } from '@/components/form-alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { canManage } from '@/config/roles'
import { useActiveBusiness } from '@/features/business/business-context'
import { errorMessage } from '@/lib/errors'
import { isPaymentStatus, isSaleStatus, SALES_PAGE_SIZE, type SaleListFilters } from './list-types'
import { SaleListCard } from './sale-list-table'
import { SaleListFiltersBar } from './sale-list-filters'
import { useSalesKpisQuery, useSalesListQuery } from './sales-list-queries'
import { SalesKpiCards } from './sales-kpis'

const DATE = /^\d{4}-\d{2}-\d{2}$/

function readFilters(p: URLSearchParams): SaleListFilters {
  const status = p.get('estado')
  const payment = p.get('pago')
  const from = p.get('desde') ?? ''
  const to = p.get('hasta') ?? ''
  return {
    q: p.get('q') ?? '',
    status: isSaleStatus(status) ? status : null,
    payment: isPaymentStatus(payment) ? payment : null,
    from: DATE.test(from) ? from : '',
    to: DATE.test(to) ? to : '',
    page: Math.max(1, Number(p.get('pagina')) || 1),
  }
}

/** Lista de ventas en `/ventas`. Filtros en la URL: `q`, `estado`, `pago`, `desde`, `hasta`, `pagina`. Staff no lee las ventas: va a `/despacho`. */
export default function SalesListPage() {
  const { org, role } = useActiveBusiness()
  const [params, setParams] = useSearchParams()
  const filters = useMemo(() => readFilters(params), [params])
  const manager = canManage(role)
  const sales = useSalesListQuery(org.id, filters)
  const kpis = useSalesKpisQuery(org.id, { q: filters.q, from: filters.from, to: filters.to })

  const update = useCallback(
    (patch: Partial<SaleListFilters>) => {
      setParams(
        (prev) => {
          const next = { ...readFilters(prev), ...patch }
          if (!('page' in patch)) next.page = 1
          const out = new URLSearchParams()
          if (next.q) out.set('q', next.q)
          if (next.status) out.set('estado', next.status)
          if (next.payment) out.set('pago', next.payment)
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

  if (!manager) return <Navigate to="/despacho" replace />

  const total = sales.data?.total ?? 0
  const pages = Math.max(1, Math.ceil(total / SALES_PAGE_SIZE))
  const hasFilters = Boolean(filters.q || filters.status || filters.payment || filters.from || filters.to)
  const first = total === 0 ? 0 : (filters.page - 1) * SALES_PAGE_SIZE + 1
  const last = Math.min(total, filters.page * SALES_PAGE_SIZE)

  return (
    <section className="flex flex-col gap-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">Ventas</h1>
          <p className="text-sm text-muted-foreground">Borradores, ventas confirmadas y anuladas.</p>
        </div>
        <Button asChild>
          <Link to="/ventas/nueva">
            <PlusIcon data-icon="inline-start" aria-hidden="true" />
            Nueva venta
          </Link>
        </Button>
      </header>
      <SalesKpiCards kpis={kpis.data} />
      {kpis.error ? <FormAlert message={`No pudimos calcular los indicadores. ${errorMessage(kpis.error)}`} /> : null}
      <SaleListFiltersBar filters={filters} onChange={update} />
      {sales.error ? <FormAlert message={`No pudimos cargar las ventas. ${errorMessage(sales.error)}`} /> : null}
      {sales.isPending ? (
        <div className="flex flex-col gap-2" role="status" aria-label="Cargando ventas">
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
        </div>
      ) : sales.data && sales.data.rows.length === 0 ? (
        <Card className="items-center gap-2 px-6 py-14 text-center">
          <ReceiptTextIcon className="size-8 text-muted-foreground" aria-hidden="true" />
          <p className="font-medium">{hasFilters ? 'No hay ventas con esos filtros' : 'Aún no hay ventas'}</p>
          <p className="max-w-sm text-sm text-muted-foreground">
            {hasFilters ? 'Prueba con otras fechas o quita algún filtro.' : 'Usa «Nueva venta» para registrar la primera.'}
          </p>
          {hasFilters ? (
            <Button variant="outline" onClick={() => setParams(new URLSearchParams(), { replace: true })}>
              Quitar filtros
            </Button>
          ) : null}
        </Card>
      ) : sales.data ? (
        <>
          <SaleListCard rows={sales.data.rows} />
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
    </section>
  )
}
