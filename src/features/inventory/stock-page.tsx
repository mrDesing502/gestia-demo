import { BoxesIcon } from 'lucide-react'
import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { FormAlert } from '@/components/form-alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { canManage } from '@/config/roles'
import { useActiveBusiness } from '@/features/business/business-context'
import { useCategoriesQuery } from '@/features/catalog/catalog-queries'
import { errorMessage } from '@/lib/errors'
import { formatQuantity } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useInventoryMutations, useStockLevelsQuery, useStockVariantsQuery, useWarehousesQuery } from './inventory-queries'
import { StockFiltersBar } from './stock-filters'
import { StockCards, StockTable } from './stock-list'
import { buildRows, filterRows, summarize } from './stock-rows'
import { PAGE_SIZE, type StockFilter, type StockFilters, type StockRow } from './types'

const EMPTY: never[] = []

function readParams(p: URLSearchParams) {
  const f = p.get('filtro')
  const filter: StockFilter = f === 'bajo' || f === 'sin' ? f : 'todos'
  return {
    q: p.get('q') ?? '',
    categoryId: p.get('categoria'),
    filter,
    bodega: p.get('bodega'),
    page: Math.max(1, Number(p.get('pagina')) || 1),
  }
}

function Indicator({ label, value, hint, tone }: { label: string; value: string; hint: string; tone?: 'warning' | 'destructive' }) {
  return (
    <Card className="gap-0 px-4 py-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={cn('font-heading text-2xl font-semibold tabular-nums', tone === 'warning' && 'text-warning', tone === 'destructive' && 'text-destructive')}>{value}</p>
      <p className="text-xs text-muted-foreground">{hint}</p>
    </Card>
  )
}

export default function StockPage() {
  const { org, role } = useActiveBusiness()
  const canEdit = canManage(role)
  const [params, setParams] = useSearchParams()
  const p = useMemo(() => readParams(params), [params])
  const warehouses = useWarehousesQuery(org.id)
  const variants = useStockVariantsQuery(org.id)
  const levels = useStockLevelsQuery(org.id)
  const categories = useCategoriesQuery(org.id)
  const { setMinStock } = useInventoryMutations(org.id)

  const list = warehouses.data ?? EMPTY
  // Sin parámetro: la principal (o la primera activa). "todas" suma todas las bodegas.
  const warehouseId = p.bodega === 'todas' ? null : (list.find((w) => w.id === p.bodega) ?? list.find((w) => w.is_default) ?? list.find((w) => w.is_active) ?? list[0])?.id ?? null
  const warehouse = list.find((w) => w.id === warehouseId)

  const filters = useMemo<StockFilters>(
    () => ({ q: p.q, categoryId: p.categoryId, filter: p.filter, warehouseId, page: p.page }),
    [p.q, p.categoryId, p.filter, warehouseId, p.page],
  )

  const update = useCallback(
    (patch: Partial<StockFilters>) => {
      setParams(
        (prev) => {
          const cur = readParams(prev)
          const next = {
            q: 'q' in patch ? (patch.q ?? '') : cur.q,
            categoryId: 'categoryId' in patch ? (patch.categoryId ?? null) : cur.categoryId,
            filter: patch.filter ?? cur.filter,
            bodega: 'warehouseId' in patch ? (patch.warehouseId ?? 'todas') : cur.bodega,
            page: patch.page ?? 1,
          }
          const out = new URLSearchParams()
          if (next.q) out.set('q', next.q)
          if (next.categoryId) out.set('categoria', next.categoryId)
          if (next.filter !== 'todos') out.set('filtro', next.filter)
          if (next.bodega) out.set('bodega', next.bodega)
          if (next.page > 1) out.set('pagina', String(next.page))
          return out
        },
        { replace: true },
      )
    },
    [setParams],
  )

  const all = useMemo(() => buildRows(variants.data ?? EMPTY, levels.data ?? EMPTY, warehouseId), [variants.data, levels.data, warehouseId])
  const summary = useMemo(() => summarize(all), [all])
  const rows = useMemo(() => filterRows(all, filters, categories.data ?? EMPTY), [all, filters, categories.data])
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE))
  const page = Math.min(p.page, pages)
  const visible = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  const from = rows.length === 0 ? 0 : (page - 1) * PAGE_SIZE + 1
  const to = Math.min(rows.length, page * PAGE_SIZE)
  const hasFilters = Boolean(p.q || p.categoryId || p.filter !== 'todos')

  const loading = warehouses.isPending || variants.isPending || levels.isPending
  const error = warehouses.error ?? variants.error ?? levels.error
  const scope = warehouse ? warehouse.name : 'Todas las bodegas'
  // Con una bodega elegida el mínimo es de esa bodega; con "todas" solo se suma y no se edita.
  const canEditMin = canEdit && warehouseId !== null

  async function saveMin(row: StockRow, value: number) {
    if (!warehouseId) return
    await setMinStock.mutateAsync({ warehouseId, variantId: row.id, minStock: value })
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Indicator label="Variantes con existencias" value={formatQuantity(summary.withStock)} hint={`de ${formatQuantity(summary.total)} activas`} />
        <Indicator label="Bajo mínimo" value={formatQuantity(summary.low)} hint="revisa antes de vender" tone={summary.low > 0 ? 'warning' : undefined} />
        <Indicator label="Sin existencias" value={formatQuantity(summary.out)} hint="no se pueden despachar" tone={summary.out > 0 ? 'destructive' : undefined} />
        <Indicator label="Unidades" value={formatQuantity(summary.units)} hint={scope} />
      </div>
      <StockFiltersBar filters={filters} warehouseId={warehouseId} warehouses={list} categories={categories.data ?? EMPTY} onChange={update} />
      {error ? <FormAlert message={`No pudimos cargar las existencias. ${errorMessage(error)}`} /> : null}
      {loading ? (
        <div className="flex flex-col gap-2" role="status" aria-label="Cargando existencias">
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
        </div>
      ) : rows.length === 0 && !error ? (
        <Card className="items-center gap-2 px-6 py-14 text-center">
          <BoxesIcon className="size-8 text-muted-foreground" aria-hidden="true" />
          <p className="font-medium">{hasFilters ? 'No hay variantes con esos filtros' : 'Aún no hay productos con existencias que mostrar'}</p>
          <p className="max-w-sm text-sm text-muted-foreground">
            {hasFilters ? 'Prueba con otra búsqueda o quita algún filtro.' : 'Crea productos en el catálogo y registra una entrada para empezar. Los servicios no llevan existencias.'}
          </p>
          {hasFilters ? (
            <Button variant="outline" onClick={() => setParams(warehouseId ? { bodega: warehouseId } : { bodega: 'todas' }, { replace: true })}>
              Quitar filtros
            </Button>
          ) : null}
        </Card>
      ) : rows.length > 0 ? (
        <>
          <Card className="gap-0 overflow-hidden p-0">
            <StockTable rows={visible} canEditMin={canEditMin} onSaveMin={saveMin} />
            <StockCards rows={visible} canEditMin={canEditMin} onSaveMin={saveMin} />
          </Card>
          {canEdit && warehouseId === null ? <p className="text-xs text-muted-foreground">Con todas las bodegas el mínimo es la suma de cada una. Elige una bodega para editarlo.</p> : null}
          <nav aria-label="Paginación" className="flex items-center justify-between gap-2 text-sm">
            <p className="text-muted-foreground" aria-live="polite">
              {from}–{to} de {rows.length}
            </p>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => update({ page: page - 1 })}>
                Anterior
              </Button>
              <span className="text-muted-foreground tabular-nums">
                {page} / {pages}
              </span>
              <Button variant="outline" size="sm" disabled={page >= pages} onClick={() => update({ page: page + 1 })}>
                Siguiente
              </Button>
            </div>
          </nav>
        </>
      ) : null}
    </div>
  )
}
