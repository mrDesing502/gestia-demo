import { PackagePlusIcon, PlusIcon } from 'lucide-react'
import { useCallback, useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { FormAlert } from '@/components/form-alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useActiveBusiness } from '@/features/business/business-context'
import { isPaymentStatus } from '@/features/sales/list-types'
import { errorMessage } from '@/lib/errors'
import { isPurchaseStatus, PURCHASES_PAGE_SIZE, type PurchaseListFilters } from './list-types'
import { PurchaseListFiltersBar } from './purchase-list-filters'
import { PurchaseListCard } from './purchase-list-table'
import { usePurchasesListQuery } from './purchase-list-queries'

const DATE = /^\d{4}-\d{2}-\d{2}$/

function readFilters(p: URLSearchParams): PurchaseListFilters {
  const status = p.get('estado')
  const payment = p.get('pago')
  const from = p.get('desde') ?? ''
  const to = p.get('hasta') ?? ''
  return {
    q: p.get('q') ?? '',
    status: isPurchaseStatus(status) ? status : null,
    payment: isPaymentStatus(payment) ? payment : null,
    from: DATE.test(from) ? from : '',
    to: DATE.test(to) ? to : '',
    page: Math.max(1, Number(p.get('pagina')) || 1),
  }
}

/** Lista de compras en `/compras`. Filtros en la URL: `q`, `estado`, `pago`, `desde`, `hasta`, `pagina`. La ruta ya exige módulo y rol owner/admin. */
export default function PurchasesListPage() {
  const { org } = useActiveBusiness()
  const [params, setParams] = useSearchParams()
  const filters = useMemo(() => readFilters(params), [params])
  const purchases = usePurchasesListQuery(org.id, filters)

  const update = useCallback(
    (patch: Partial<PurchaseListFilters>) => {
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

  const total = purchases.data?.total ?? 0
  const pages = Math.max(1, Math.ceil(total / PURCHASES_PAGE_SIZE))
  const hasFilters = Boolean(filters.q || filters.status || filters.payment || filters.from || filters.to)
  const first = total === 0 ? 0 : (filters.page - 1) * PURCHASES_PAGE_SIZE + 1
  const last = Math.min(total, filters.page * PURCHASES_PAGE_SIZE)

  return (
    <section className="flex flex-col gap-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">Compras</h1>
          <p className="text-sm text-muted-foreground">Borradores, compras recibidas y anuladas.</p>
        </div>
        <Button asChild>
          <Link to="/compras/nueva">
            <PlusIcon data-icon="inline-start" aria-hidden="true" />
            Nueva compra
          </Link>
        </Button>
      </header>
      <PurchaseListFiltersBar filters={filters} onChange={update} />
      {purchases.error ? <FormAlert message={`No pudimos cargar las compras. ${errorMessage(purchases.error)}`} /> : null}
      {purchases.isPending ? (
        <div className="flex flex-col gap-2" role="status" aria-label="Cargando compras">
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
        </div>
      ) : purchases.data && purchases.data.rows.length === 0 ? (
        <Card className="items-center gap-2 px-6 py-14 text-center">
          <PackagePlusIcon className="size-8 text-muted-foreground" aria-hidden="true" />
          <p className="font-medium">{hasFilters ? 'No hay compras con esos filtros' : 'Aún no hay compras'}</p>
          <p className="max-w-sm text-sm text-muted-foreground">
            {hasFilters ? 'Prueba con otras fechas o quita algún filtro.' : 'Usa «Nueva compra» para registrar la primera.'}
          </p>
          {hasFilters ? (
            <Button variant="outline" onClick={() => setParams(new URLSearchParams(), { replace: true })}>
              Quitar filtros
            </Button>
          ) : null}
        </Card>
      ) : purchases.data ? (
        <>
          <PurchaseListCard rows={purchases.data.rows} />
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
