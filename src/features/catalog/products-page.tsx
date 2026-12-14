import { PackageSearchIcon } from 'lucide-react'
import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { FormAlert } from '@/components/form-alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { canManage } from '@/config/roles'
import { useActiveBusiness } from '@/features/business/business-context'
import { errorMessage } from '@/lib/errors'
import { useBrandsQuery, useCategoriesQuery, useProductsQuery } from './catalog-queries'
import { ProductFiltersBar } from './product-filters'
import { ProductCards, ProductTable } from './product-list'
import { PAGE_SIZE, type ProductFilters, type StatusFilter } from './types'

const EMPTY: never[] = []

function readFilters(p: URLSearchParams): ProductFilters {
  const st = p.get('estado')
  const status: StatusFilter = st === 'inactivos' || st === 'todos' ? st : 'activos'
  return {
    q: p.get('q') ?? '',
    categoryId: p.get('categoria'),
    brandId: p.get('marca'),
    status,
    servicesOnly: p.get('servicios') === '1',
    page: Math.max(1, Number(p.get('pagina')) || 1),
  }
}

export default function ProductsPage() {
  const { org, role } = useActiveBusiness()
  const [params, setParams] = useSearchParams()
  const filters = useMemo(() => readFilters(params), [params])
  const categories = useCategoriesQuery(org.id)
  const brands = useBrandsQuery(org.id)
  const products = useProductsQuery(org.id, filters, categories.data ?? EMPTY)

  const update = useCallback(
    (patch: Partial<ProductFilters>) => {
      setParams(
        (prev) => {
          const next = { ...readFilters(prev), ...patch }
          if (!('page' in patch)) next.page = 1
          const out = new URLSearchParams()
          if (next.q) out.set('q', next.q)
          if (next.categoryId) out.set('categoria', next.categoryId)
          if (next.brandId) out.set('marca', next.brandId)
          if (next.status !== 'activos') out.set('estado', next.status)
          if (next.servicesOnly) out.set('servicios', '1')
          if (next.page > 1) out.set('pagina', String(next.page))
          return out
        },
        { replace: true },
      )
    },
    [setParams],
  )

  const total = products.data?.total ?? 0
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const hasFilters = Boolean(filters.q || filters.categoryId || filters.brandId || filters.servicesOnly || filters.status !== 'activos')
  const from = total === 0 ? 0 : (filters.page - 1) * PAGE_SIZE + 1
  const to = Math.min(total, filters.page * PAGE_SIZE)

  return (
    <div className="flex flex-col gap-4">
      <ProductFiltersBar filters={filters} categories={categories.data ?? EMPTY} brands={brands.data ?? EMPTY} onChange={update} />
      {products.error ? <FormAlert message={`No pudimos cargar los productos. ${errorMessage(products.error)}`} /> : null}
      {products.isPending ? (
        <div className="flex flex-col gap-2" role="status" aria-label="Cargando productos">
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
        </div>
      ) : products.data && products.data.rows.length === 0 ? (
        <Card className="items-center gap-2 px-6 py-14 text-center">
          <PackageSearchIcon className="size-8 text-muted-foreground" aria-hidden="true" />
          <p className="font-medium">{hasFilters ? 'No hay productos con esos filtros' : 'Aún no hay productos'}</p>
          <p className="max-w-sm text-sm text-muted-foreground">
            {hasFilters ? 'Prueba con otra búsqueda o quita algún filtro.' : canManage(role) ? 'Usa «Nuevo producto» para crear el primero.' : 'Cuando el equipo los cree, aparecerán aquí.'}
          </p>
          {hasFilters ? (
            <Button variant="outline" onClick={() => setParams(new URLSearchParams(), { replace: true })}>
              Quitar filtros
            </Button>
          ) : null}
        </Card>
      ) : products.data ? (
        <>
          <Card className="gap-0 overflow-hidden p-0">
            <ProductTable rows={products.data.rows} categories={categories.data ?? EMPTY} brands={brands.data ?? EMPTY} />
            <ProductCards rows={products.data.rows} categories={categories.data ?? EMPTY} brands={brands.data ?? EMPTY} />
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
