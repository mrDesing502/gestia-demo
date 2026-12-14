import { PackageCheckIcon } from 'lucide-react'
import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { FormAlert } from '@/components/form-alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useActiveBusiness } from '@/features/business/business-context'
import { useWarehousesQuery } from '@/features/inventory/inventory-queries'
import { errorMessage } from '@/lib/errors'
import { cn } from '@/lib/utils'
import { DispatchDetail } from './dispatch-detail'
import { DispatchFiltersBar } from './dispatch-filters'
import { DispatchList } from './dispatch-list'
import { useDispatchOrdersQuery } from './dispatch-queries'
import type { DispatchFilters } from './dispatch-schema'

const DATE = /^\d{4}-\d{2}-\d{2}$/

type Params = DispatchFilters & { orderId: string | null }

function read(p: URLSearchParams): Params {
  const date = p.get('fecha') ?? ''
  return { warehouseId: p.get('bodega'), date: DATE.test(date) ? date : '', orderId: p.get('pedido') }
}

/**
 * Despacho en `/despacho`: pedidos confirmados por bodega y fecha, solo con productos y cantidades (sin montos).
 * Visible para owner, admin y staff. En la URL: `bodega`, `fecha` (hora de Guatemala) y `pedido` (el abierto).
 * El backend no tiene estados de despacho (preparando, listo, entregado), así que no hay acciones de avance.
 */
export default function DispatchPage() {
  const { org } = useActiveBusiness()
  const [params, setParams] = useSearchParams()
  const current = useMemo(() => read(params), [params])
  const filters = useMemo<DispatchFilters>(() => ({ warehouseId: current.warehouseId, date: current.date }), [current.warehouseId, current.date])
  const warehouses = useWarehousesQuery(org.id)
  const orders = useDispatchOrdersQuery(org.id, filters)

  const write = useCallback(
    (next: Params) => {
      const out = new URLSearchParams()
      if (next.warehouseId) out.set('bodega', next.warehouseId)
      if (next.date) out.set('fecha', next.date)
      if (next.orderId) out.set('pedido', next.orderId)
      setParams(out, { replace: true })
    },
    [setParams],
  )
  const update = useCallback((patch: Partial<DispatchFilters>) => write({ ...read(params), ...patch, orderId: null }), [params, write])

  const list = useMemo(() => orders.data?.pages.flat() ?? [], [orders.data])
  const selected = list.find((o) => o.sale_id === current.orderId) ?? null
  const hasFilters = Boolean(filters.warehouseId || filters.date)

  return (
    <section className="flex flex-col gap-4">
      <header>
        <h1 className="text-xl font-semibold">Despacho</h1>
        <p className="text-sm text-muted-foreground">Pedidos confirmados por preparar, con productos y cantidades.</p>
      </header>
      <DispatchFiltersBar filters={filters} warehouses={warehouses.data ?? []} onChange={update} />
      {orders.isPending ? (
        <Skeleton className="h-64 w-full" role="status" aria-label="Cargando pedidos" />
      ) : orders.error ? (
        <div className="flex flex-col items-start gap-2">
          <FormAlert message={`No pudimos cargar los pedidos. ${errorMessage(orders.error)}`} />
          <Button variant="outline" onClick={() => orders.refetch()}>
            Reintentar
          </Button>
        </div>
      ) : list.length === 0 ? (
        <Card className="flex flex-col items-center gap-2 px-6 py-16 text-center">
          <PackageCheckIcon className="size-8 text-muted-foreground" aria-hidden="true" />
          <p className="font-medium">{hasFilters ? 'No hay pedidos con esos filtros' : 'No hay pedidos confirmados'}</p>
          <p className="max-w-sm text-sm text-muted-foreground">
            {hasFilters ? 'Prueba con otra fecha o con todas las bodegas.' : 'Cuando se confirme una venta, aparecerá aquí para prepararla.'}
          </p>
          {hasFilters ? (
            <Button variant="outline" onClick={() => update({ warehouseId: null, date: '' })}>
              Quitar filtros
            </Button>
          ) : null}
        </Card>
      ) : (
        <div className="flex flex-wrap items-start gap-4">
          <div className={cn('flex min-w-0 flex-[999_1_30rem] flex-col gap-3', selected && 'max-lg:hidden')}>
            <DispatchList orders={list} selectedId={selected?.sale_id ?? null} onSelect={(id) => write({ ...current, orderId: id })} />
            {orders.hasNextPage ? (
              <Button variant="outline" className="self-center" disabled={orders.isFetchingNextPage} onClick={() => orders.fetchNextPage()}>
                {orders.isFetchingNextPage ? 'Cargando…' : 'Mostrar más'}
              </Button>
            ) : null}
          </div>
          <div className={cn('min-w-0 flex-[1_1_20rem]', !selected && 'max-lg:hidden')}>
            {selected ? (
              <DispatchDetail order={selected} onBack={() => write({ ...current, orderId: null })} />
            ) : (
              <Card className="px-6 py-12 text-center text-sm text-muted-foreground">Elige un pedido para ver qué productos preparar.</Card>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
