import { HistoryIcon } from 'lucide-react'
import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { FormAlert } from '@/components/form-alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { canManage } from '@/config/roles'
import { useActiveBusiness } from '@/features/business/business-context'
import { errorMessage } from '@/lib/errors'
import { run, selectRows } from '@/demo'
import { useQuery } from '@tanstack/react-query'
import { useMovementsQuery, useWarehousesQuery } from './inventory-queries'
import { MovementFiltersBar } from './movement-filters'
import { MovementCards, MovementTable } from './movement-list'
import { isMovementType, PAGE_SIZE, type MovementFilters } from './types'

const EMPTY: never[] = []
const DATE = /^\d{4}-\d{2}-\d{2}$/

function readFilters(p: URLSearchParams): MovementFilters {
  const type = p.get('tipo') ?? ''
  const from = p.get('desde') ?? ''
  const to = p.get('hasta') ?? ''
  return {
    q: p.get('q') ?? '',
    type: isMovementType(type) ? type : null,
    warehouseId: p.get('bodega'),
    variantId: p.get('variante'),
    from: DATE.test(from) ? from : '',
    to: DATE.test(to) ? to : '',
    page: Math.max(1, Number(p.get('pagina')) || 1),
  }
}

function useVariantLabel(orgId: string, variantId: string | null) {
  return useQuery({
    queryKey: ['inventory', orgId, 'variant-label', variantId],
    enabled: Boolean(variantId),
    queryFn: () =>
      run(() => {
        const variant = selectRows('product_variants').find((v) => v.id === variantId)
        if (!variant) return null
        const product = selectRows('products').find((p) => p.id === variant.product_id)
        return `${product?.name ?? 'Producto'} · ${variant.name}`
      }),
  })
}

export default function MovementsPage() {
  const { org, role } = useActiveBusiness()
  const [params, setParams] = useSearchParams()
  const filters = useMemo(() => readFilters(params), [params])
  const warehouses = useWarehousesQuery(org.id)
  const movements = useMovementsQuery(org.id, filters, canManage(role))
  const label = useVariantLabel(org.id, filters.variantId)

  const update = useCallback(
    (patch: Partial<MovementFilters>) => {
      setParams(
        (prev) => {
          const next = { ...readFilters(prev), ...patch }
          if (!('page' in patch)) next.page = 1
          const out = new URLSearchParams()
          if (next.q) out.set('q', next.q)
          if (next.type) out.set('tipo', next.type)
          if (next.warehouseId) out.set('bodega', next.warehouseId)
          if (next.variantId) out.set('variante', next.variantId)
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
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const hasFilters = Boolean(filters.q || filters.type || filters.warehouseId || filters.variantId || filters.from || filters.to)
  const from = total === 0 ? 0 : (filters.page - 1) * PAGE_SIZE + 1
  const to = Math.min(total, filters.page * PAGE_SIZE)

  return (
    <div className="flex flex-col gap-4">
      <MovementFiltersBar filters={filters} warehouses={warehouses.data ?? EMPTY} variantLabel={label.data ?? null} onChange={update} />
      {movements.error ? <FormAlert message={`No pudimos cargar los movimientos. ${errorMessage(movements.error)}`} /> : null}
      {movements.isPending ? (
        <div className="flex flex-col gap-2" role="status" aria-label="Cargando movimientos">
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
        </div>
      ) : movements.data && movements.data.rows.length === 0 ? (
        <Card className="items-center gap-2 px-6 py-14 text-center">
          <HistoryIcon className="size-8 text-muted-foreground" aria-hidden="true" />
          <p className="font-medium">{hasFilters ? 'No hay movimientos con esos filtros' : 'Aún no hay movimientos'}</p>
          <p className="max-w-sm text-sm text-muted-foreground">
            {hasFilters ? 'Prueba con otras fechas o quita algún filtro.' : 'Aquí quedará cada entrada, salida y traslado, con quién lo hizo. No se editan ni se borran.'}
          </p>
          {hasFilters ? (
            <Button variant="outline" onClick={() => setParams(new URLSearchParams(), { replace: true })}>
              Quitar filtros
            </Button>
          ) : null}
        </Card>
      ) : movements.data ? (
        <>
          <Card className="gap-0 overflow-hidden p-0">
            <MovementTable data={movements.data} warehouses={warehouses.data ?? EMPTY} />
            <MovementCards data={movements.data} warehouses={warehouses.data ?? EMPTY} />
          </Card>
          <nav aria-label="Paginación" className="flex items-center justify-between gap-2 text-sm">
            <p className="text-muted-foreground" aria-live="polite">
              {from}–{to} de {total}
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
    </div>
  )
}
